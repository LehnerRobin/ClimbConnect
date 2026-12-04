using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Aktivität pro Gebiet für „Beliebte Gebiete“ auf der Startseite: Begehungen + frühere Teilnehmer.</summary>
public class AreaActivityTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AreaActivityTests(ClimbConnectFactory factory) => _factory = factory;

    [Fact]
    public async Task ZaehltBegehungenUndFruehereTeilnehmer()
    {
        var tag = $"Aktiv{Guid.NewGuid():N}"[..14];
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var users = await db.Users.OrderBy(u => u.Id).Take(2).Select(u => u.Id).ToListAsync();

            var area = new Area { Name = $"{tag} Voll" };
            var empty = new Area { Name = $"{tag} Leer" };
            db.AddRange(area, empty);
            await db.SaveChangesAsync();
            var sector = new Sector { AreaId = area.Id, Name = "S" };
            db.Add(sector);
            await db.SaveChangesAsync();
            var route = new Route { SectorId = sector.Id, Name = "R", Grade = "6a" };
            db.Add(route);
            await db.SaveChangesAsync();

            db.AddRange(
                new Progress { UserId = users[0], RouteId = route.Id, Status = "Rotpunkt", Date = DateOnly.FromDateTime(DateTime.UtcNow) },
                new Progress { UserId = users[1], RouteId = route.Id, Status = "Projekt", Date = DateOnly.FromDateTime(DateTime.UtcNow) });

            // Ein vergangener Termin mit 2 Leuten zählt, ein künftiger nicht
            var past = new Appointment { AreaId = area.Id, CreatedByUserId = users[0], Title = "alt", Date = DateTime.UtcNow.AddDays(-10) };
            var future = new Appointment { AreaId = area.Id, CreatedByUserId = users[0], Title = "neu", Date = DateTime.UtcNow.AddDays(10) };
            db.AddRange(past, future);
            await db.SaveChangesAsync();
            db.AddRange(
                new AppointmentUser { AppointmentId = past.Id, UserId = users[0] },
                new AppointmentUser { AppointmentId = past.Id, UserId = users[1] },
                new AppointmentUser { AppointmentId = future.Id, UserId = users[1] });
            await db.SaveChangesAsync();
        }

        var items = (await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas?search={tag}&pageSize=100"))
            .GetProperty("items").EnumerateArray().ToList();
        var voll = items.First(a => a.GetProperty("name").GetString()!.EndsWith("Voll"));
        var leer = items.First(a => a.GetProperty("name").GetString()!.EndsWith("Leer"));

        Assert.Equal(2, voll.GetProperty("ascentCount").GetInt32());
        Assert.Equal(2, voll.GetProperty("pastVisitors").GetInt32());
        Assert.Equal(0, leer.GetProperty("ascentCount").GetInt32());
        Assert.Equal(0, leer.GetProperty("pastVisitors").GetInt32());
    }
}
