using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>
/// Laufende Termine, Auschecken und vergangene Sessions (#242).
/// </summary>
public class RunningAppointmentTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public RunningAppointmentTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<(HttpClient Client, int UserId)> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new { email, password }))
            .Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return (client, login.GetProperty("id").GetInt32());
    }

    /// <summary>Gebiet mit einem Termin zum angegebenen Zeitpunkt; Ersteller und weitere Teilnehmer.</summary>
    private async Task<(int AreaId, int AppointmentId)> SeedAsync(DateTime dateUtc, int creatorId, params int[] others)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var area = new Area { Name = $"Lauf_{Guid.NewGuid()}" };
        db.Add(area);
        await db.SaveChangesAsync();
        var appointment = new Appointment
        {
            AreaId = area.Id, CreatedByUserId = creatorId, Title = "Session", Date = dateUtc,
            MeetingPoint = "Parkplatz", CreatedBy = await db.Users.FirstAsync(u => u.Id == creatorId)
        };
        foreach (var id in others.Prepend(creatorId))
            appointment.AppointmentUsers.Add(new AppointmentUser { UserId = id });
        db.Add(appointment);
        await db.SaveChangesAsync();
        return (area.Id, appointment.Id);
    }

    /// <summary>Ein Zeitpunkt, der heute (Wiener Zeit) schon vorbei ist – kurz nach Mitternacht.</summary>
    private static DateTime EarlierToday() => AppTime.TodayInViennaUtc().StartUtc.AddMinutes(1);

    [Fact]
    public void IsRunning_VomStartBisTagesende()
    {
        var now = new DateTime(2026, 7, 1, 12, 0, 0, DateTimeKind.Utc);   // 14:00 in Wien
        Assert.True(AppTime.IsRunning(now.AddHours(-3), now));            // heute 11:00 gestartet
        Assert.False(AppTime.IsRunning(now.AddHours(1), now));            // startet erst
        Assert.True(AppTime.IsRunning(now.AddHours(-13), now));           // heute 01:00 Wien
        Assert.False(AppTime.IsRunning(now.AddHours(-15), now));          // gestern 23:00 Wien
    }

    [Fact]
    public async Task LaufenderTermin_IstMarkiert_UndAuscheckenZähltNichtMehrAlsAnwesend()
    {
        var (admin, adminId) = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (user, userId)   = await LoginAsync("user@climbconnect.at", "User1234!");
        var (areaId, id)     = await SeedAsync(EarlierToday(), adminId, userId);

        var list = await user.GetFromJsonAsync<JsonElement>($"/api/areas/{areaId}/appointments");
        var entry = list.EnumerateArray().Single(a => a.GetProperty("id").GetInt32() == id);
        Assert.True(entry.GetProperty("isRunning").GetBoolean());
        Assert.Equal(2, entry.GetProperty("presentCount").GetInt32());

        Assert.Equal(HttpStatusCode.NoContent, (await user.PostAsync($"/api/appointments/{id}/checkout", null)).StatusCode);

        var detail = await user.GetFromJsonAsync<JsonElement>($"/api/appointments/{id}");
        Assert.Equal(2, detail.GetProperty("participantCount").GetInt32());
        Assert.Equal(1, detail.GetProperty("presentCount").GetInt32());
        Assert.Contains(detail.GetProperty("participants").EnumerateArray(),
            p => p.GetProperty("userId").GetInt32() == userId && p.GetProperty("checkedOut").GetBoolean());

        var after = (await user.GetFromJsonAsync<JsonElement>($"/api/areas/{areaId}/appointments"))
            .EnumerateArray().Single(a => a.GetProperty("id").GetInt32() == id);
        Assert.True(after.GetProperty("isCheckedOut").GetBoolean());

        // Gebietsliste: "Jetzt dort" zählt nur noch den Admin
        var areas = await admin.GetFromJsonAsync<JsonElement>("/api/areas?pageSize=100");
        var area = areas.GetProperty("items").EnumerateArray().Single(a => a.GetProperty("id").GetInt32() == areaId);
        Assert.Equal(1, area.GetProperty("nowVisitors").GetInt32());
    }

    [Fact]
    public async Task Auschecken_NurBeiLaufendemTerminUndAlsTeilnehmer()
    {
        var (admin, adminId) = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (user, _)        = await LoginAsync("user@climbconnect.at", "User1234!");

        var (_, future) = await SeedAsync(DateTime.UtcNow.AddDays(2), adminId);
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.PostAsync($"/api/appointments/{future}/checkout", null)).StatusCode);

        var (_, running) = await SeedAsync(EarlierToday(), adminId);
        Assert.Equal(HttpStatusCode.NotFound, (await user.PostAsync($"/api/appointments/{running}/checkout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await _factory.CreateClient().PostAsync($"/api/appointments/{running}/checkout", null)).StatusCode);
    }

    [Fact]
    public async Task VergangenerTermin_WirdAlsSessionGespeichertUndGelöscht()
    {
        var (admin, adminId) = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (user, userId)   = await LoginAsync("user@climbconnect.at", "User1234!");
        var yesterday = AppTime.TodayInViennaUtc().StartUtc.AddHours(-5);
        var (areaId, id) = await SeedAsync(yesterday, adminId, userId);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.AppointmentUsers.Single(au => au.AppointmentId == id && au.UserId == userId).CheckedOutAtUtc = yesterday.AddHours(2);
            db.PinnwandPosts.Add(new PinnwandPost { AppointmentId = id, UserId = userId, Text = "Bis gleich" });
            await db.SaveChangesAsync();

            Assert.True(await AppointmentArchiveService.ArchiveEndedAsync(db, DateTime.UtcNow) >= 1);
        }

        // Termin und Pinnwand sind weg
        Assert.Equal(HttpStatusCode.NotFound, (await user.GetAsync($"/api/appointments/{id}")).StatusCode);
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.False(await db.PinnwandPosts.AnyAsync(p => p.AppointmentId == id));
            Assert.False(await db.AppointmentUsers.AnyAsync(au => au.AppointmentId == id));
        }

        // Jeder Teilnehmer hat seine eigene Kopie
        var mine = (await user.GetFromJsonAsync<JsonElement>("/api/users/me/sessions")).EnumerateArray()
            .Single(s => s.GetProperty("areaId").GetInt32() == areaId);
        Assert.Equal("Session", mine.GetProperty("title").GetString());
        Assert.Equal("Parkplatz", mine.GetProperty("meetingPoint").GetString());
        Assert.Equal(2, mine.GetProperty("participantCount").GetInt32());
        Assert.Equal(2, mine.GetProperty("participants").GetArrayLength());
        Assert.True(mine.GetProperty("checkedOut").GetBoolean());
        Assert.False(mine.GetProperty("wasCreator").GetBoolean());

        var adminSession = (await admin.GetFromJsonAsync<JsonElement>("/api/users/me/sessions")).EnumerateArray()
            .Single(s => s.GetProperty("areaId").GetInt32() == areaId);
        Assert.True(adminSession.GetProperty("wasCreator").GetBoolean());
        Assert.False(adminSession.GetProperty("checkedOut").GetBoolean());
    }

    [Fact]
    public async Task HeutigeUndKommendeTermine_BleibenStehen()
    {
        var (_, adminId) = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (_, today)  = await SeedAsync(EarlierToday(), adminId);
        var (_, future) = await SeedAsync(DateTime.UtcNow.AddDays(1), adminId);

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await AppointmentArchiveService.ArchiveEndedAsync(db, DateTime.UtcNow);
        Assert.True(await db.Appointments.AnyAsync(a => a.Id == today));
        Assert.True(await db.Appointments.AnyAsync(a => a.Id == future));
    }

    [Fact]
    public async Task Sessions_OhneLogin_Gibt401()
    {
        var response = await _factory.CreateClient().GetAsync("/api/users/me/sessions");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
