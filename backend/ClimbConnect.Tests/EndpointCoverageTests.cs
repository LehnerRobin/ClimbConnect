using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>
/// Erfolgs- und Berechtigungsfälle für Endpoints, die bisher keinen eigenen Test hatten (#203):
/// Community-Grad, öffentliches Profil, nächste/eigene Termine, Profil bearbeiten, Sektoren.
/// </summary>
public class EndpointCoverageTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public EndpointCoverageTests(ClimbConnectFactory factory) => _factory = factory;

    // ---------- Hilfsmethoden ----------

    private async Task<HttpClient> ClientAsync(string? email = null, string? password = null)
    {
        var client = _factory.CreateClient();
        if (email is null) return client;
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private Task<HttpClient> UserAsync()  => ClientAsync("user@climbconnect.at", "User1234!");
    private Task<HttpClient> AdminAsync() => ClientAsync("admin@climbconnect.at", "Admin1234!");

    /// <summary>Gebiet, Sektor, Route und ein eigener User – alles frisch, damit sich Tests nicht stören.</summary>
    private async Task<(int AreaId, int SectorId, int RouteId, int UserId)> SeedAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { Email = $"{Guid.NewGuid()}@test.at", Username = $"t_{Guid.NewGuid():N}"[..20] };
        var area = new Area { Name = $"Abdeckung_{Guid.NewGuid()}" };
        db.AddRange(user, area);
        await db.SaveChangesAsync();
        var sector = new Sector { AreaId = area.Id, Name = "S" };
        db.Add(sector);
        await db.SaveChangesAsync();
        var route = new Route { SectorId = sector.Id, Name = "Testkante", Grade = "6a" };
        db.Add(route);
        await db.SaveChangesAsync();
        return (area.Id, sector.Id, route.Id, user.Id);
    }

    private async Task AddProgressAsync(int userId, int routeId, string status, string? subjectiveGrade)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Add(new Progress
        {
            UserId = userId, RouteId = routeId, Status = status, ClimbingStyle = "Vorstieg",
            Attempts = 1, Date = new DateOnly(2026, 6, 1), SubjectiveGrade = subjectiveGrade
        });
        await db.SaveChangesAsync();
    }

    // ---------- Community-Grad ----------

    [Fact]
    public async Task CommunityGrade_OhneBewertungen_IstNull_MitBewertungen_Durchschnitt()
    {
        var (_, _, routeId, userId) = await SeedAsync();
        var client = await ClientAsync();

        var leer = await client.GetFromJsonAsync<JsonElement>($"/api/routes/{routeId}/community-grade");
        Assert.Equal(JsonValueKind.Null, leer.GetProperty("communityGrade").ValueKind);
        Assert.Equal(0, leer.GetProperty("voteCount").GetInt32());

        await AddProgressAsync(userId, routeId, "Rotpunkt", "6a");
        await AddProgressAsync(userId, routeId, "Flash", "6b");

        var json = await client.GetFromJsonAsync<JsonElement>($"/api/routes/{routeId}/community-grade?scale=uiaa");
        Assert.Equal("VI+", json.GetProperty("communityGrade").GetString()); // Durchschnitt 6a+ in UIAA
        Assert.Equal(2, json.GetProperty("voteCount").GetInt32());
    }

    [Fact]
    public async Task CommunityGrade_ZeigtVerteilungDerStimmen_LeichtZuerst()
    {
        var (_, _, routeId, userId) = await SeedAsync();
        var client = await ClientAsync();

        var leer = await client.GetFromJsonAsync<JsonElement>($"/api/routes/{routeId}/community-grade");
        Assert.Equal(0, leer.GetProperty("distribution").GetArrayLength());

        await AddProgressAsync(userId, routeId, "Rotpunkt", "6b");
        await AddProgressAsync(userId, routeId, "Flash", "6a");
        await AddProgressAsync(userId, routeId, "Rotpunkt", "6b");

        var json = await client.GetFromJsonAsync<JsonElement>($"/api/routes/{routeId}/community-grade");
        var dist = json.GetProperty("distribution").EnumerateArray()
            .Select(d => (d.GetProperty("grade").GetString(), d.GetProperty("votes").GetInt32()))
            .ToList();
        Assert.Equal(new[] { ("6a", 1), ("6b", 2) }, dist);
    }

    [Fact]
    public async Task CommunityGrade_UnbekannteRoute_Gibt404()
    {
        var response = await (await ClientAsync()).GetAsync("/api/routes/999999/community-grade");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ---------- Öffentliches Profil ----------

    [Fact]
    public async Task Profil_ZeigtBegehungenOhneProjekte()
    {
        var (_, _, routeId, userId) = await SeedAsync();
        await AddProgressAsync(userId, routeId, "Rotpunkt", null);
        await AddProgressAsync(userId, routeId, "Projekt", null);

        var json = await (await ClientAsync()).GetFromJsonAsync<JsonElement>($"/api/users/{userId}/profile");
        var ascents = json.GetProperty("recentAscents").EnumerateArray().ToList();
        Assert.Single(ascents);
        Assert.Equal("Testkante", ascents[0].GetProperty("routeName").GetString());
        Assert.Equal("Rotpunkt", ascents[0].GetProperty("status").GetString());
    }

    [Fact]
    public async Task Profil_UnbekannterUser_Gibt404()
    {
        var response = await (await ClientAsync()).GetAsync("/api/users/999999/profile");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ---------- Termine: nächste und eigene ----------

    [Fact]
    public async Task NächsteTermine_SindÖffentlich_UndOhneVergangene()
    {
        var (areaId, _, _, userId) = await SeedAsync();
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.AddRange(
                new Appointment { AreaId = areaId, CreatedByUserId = userId, Title = "Vorbei", Date = DateTime.UtcNow.AddDays(-2) },
                new Appointment { AreaId = areaId, CreatedByUserId = userId, Title = "Kommt", Date = DateTime.UtcNow.AddMinutes(30) });
            await db.SaveChangesAsync();
        }

        var list = (await (await ClientAsync()).GetFromJsonAsync<JsonElement>("/api/appointments/upcoming?limit=50"))
            .EnumerateArray().Select(a => a.GetProperty("title").GetString()).ToList();
        Assert.Contains("Kommt", list);
        Assert.DoesNotContain("Vorbei", list);
    }

    [Fact]
    public async Task EigeneTermine_OhneLogin_Gibt401()
    {
        var response = await (await ClientAsync()).GetAsync("/api/appointments/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task EigeneTermine_EnthaltenSelbstErstellten()
    {
        var (areaId, _, _, _) = await SeedAsync();
        var client = await UserAsync();
        var title = $"Mein Termin {Guid.NewGuid():N}"[..24];
        var created = await client.PostAsJsonAsync($"/api/areas/{areaId}/appointments",
            new { title, date = DateTime.UtcNow.AddDays(3) });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var mine = (await client.GetFromJsonAsync<JsonElement>("/api/appointments/me")).EnumerateArray()
            .Single(a => a.GetProperty("title").GetString() == title);
        Assert.True(mine.GetProperty("isCreator").GetBoolean());
    }

    // ---------- Eigenes Profil bearbeiten ----------

    [Fact]
    public async Task ProfilBearbeiten_OhneLogin_Gibt401()
    {
        var response = await (await ClientAsync()).PutAsJsonAsync("/api/users/me/profile",
            new { bio = "x", preferredGradeScale = "french" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ProfilBearbeiten_UngültigeSkala_Gibt400_GültigeGibt200()
    {
        var client = await UserAsync();
        var bad = await client.PutAsJsonAsync("/api/users/me/profile", new { bio = "Hallo", preferredGradeScale = "klingonisch" });
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);

        // Skala bleibt "french", damit andere Tests mit diesem User nicht beeinflusst werden
        var ok = await client.PutAsJsonAsync("/api/users/me/profile", new { bio = "Hallo", preferredGradeScale = "french" });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
    }

    // ---------- Sektoren ----------

    [Fact]
    public async Task SektorAnlegen_AlsUser_Gibt403_AlsAdmin_Gibt201()
    {
        var (areaId, _, _, _) = await SeedAsync();

        var asUser = await (await UserAsync()).PostAsJsonAsync($"/api/areas/{areaId}/sectors", new { name = "Neu" });
        Assert.Equal(HttpStatusCode.Forbidden, asUser.StatusCode);

        var admin = await AdminAsync();
        var created = await admin.PostAsJsonAsync($"/api/areas/{areaId}/sectors", new { name = "Neu", description = "Test" });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var sectors = await admin.GetFromJsonAsync<JsonElement>($"/api/areas/{areaId}/sectors");
        Assert.Contains(sectors.EnumerateArray(), s => s.GetProperty("name").GetString() == "Neu");
    }

    [Fact]
    public async Task SektorAnlegen_UnbekanntesGebiet_Gibt404()
    {
        var response = await (await AdminAsync()).PostAsJsonAsync("/api/areas/999999/sectors", new { name = "X" });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
