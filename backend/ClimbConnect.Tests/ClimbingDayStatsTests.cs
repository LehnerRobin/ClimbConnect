using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>
/// Grad-Entwicklung pro Klettertag (#253): Durchschnitt und Peak pro Tag, Duplikate zählen
/// einmal, Projekte gar nicht.
/// </summary>
public class ClimbingDayStatsTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public ClimbingDayStatsTests(ClimbConnectFactory factory) => _factory = factory;

    /// <summary>Legt einen eigenen User mit Begehungen an zwei Tagen an und gibt seine Id zurück.</summary>
    private async Task<(int UserId, int HardRouteId)> SeedAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var user = new User { Email = $"{Guid.NewGuid()}@test.at", Username = $"tag_{Guid.NewGuid():N}"[..20] };
        var area = new Area { Name = $"Tagesgebiet_{Guid.NewGuid()}" };
        db.AddRange(user, area);
        await db.SaveChangesAsync();
        var sector = new Sector { AreaId = area.Id, Name = "S" };
        db.Add(sector);
        await db.SaveChangesAsync();

        Route R(string name, string grade) => new() { SectorId = sector.Id, Name = name, Grade = grade };
        var easy = R("Leicht", "6a");
        var mid  = R("Mittel", "6b");
        var hard = R("Schwer", "7a");
        db.AddRange(easy, mid, hard);
        await db.SaveChangesAsync();

        var day1 = new DateOnly(2026, 5, 1);
        var day2 = new DateOnly(2026, 5, 8);
        Progress P(Route r, string status, DateOnly d) =>
            new() { UserId = user.Id, RouteId = r.Id, Status = status, ClimbingStyle = "Vorstieg", Attempts = 1, Date = d };
        db.AddRange(
            // Tag 1: 6a zweimal (zählt einmal) und 6b → Durchschnitt aus 6a und 6b
            P(easy, "Rotpunkt", day1), P(easy, "Flash", day1), P(mid, "Rotpunkt", day1),
            // Tag 2: 7a nur als Projekt (zählt nicht), 6b geklettert
            P(hard, "Projekt", day2), P(mid, "Onsight", day2));
        await db.SaveChangesAsync();
        return (user.Id, hard.Id);
    }

    [Fact]
    public async Task Stats_RechnetDurchschnittUndPeakProKlettertag()
    {
        var (userId, hardRouteId) = await SeedAsync();
        var json = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/users/{userId}/stats");
        var days = json.GetProperty("climbingDays").EnumerateArray().ToList();

        Assert.Equal(2, days.Count);

        // Tag 1: zwei verschiedene Routen (Duplikat zählt einmal), Durchschnitt zwischen 6a und 6b
        var d1 = days[0];
        Assert.Equal("2026-05-01", d1.GetProperty("date").GetString());
        Assert.Equal(2, d1.GetProperty("routes").GetInt32());
        var expectedAvg = (GradeConversionService.Rank("6a") + GradeConversionService.Rank("6b")) / 2.0;
        Assert.Equal(expectedAvg, d1.GetProperty("averageRank").GetDouble(), 2);
        Assert.Equal("6b", d1.GetProperty("peakGrade").GetString());
        Assert.Equal("Mittel", d1.GetProperty("peakRouteName").GetString());

        // Tag 2: das 7a-Projekt zählt nicht – Peak ist die 6b
        var d2 = days[1];
        Assert.Equal(1, d2.GetProperty("routes").GetInt32());
        Assert.Equal("6b", d2.GetProperty("peakGrade").GetString());
        Assert.NotEqual(hardRouteId, d2.GetProperty("peakRouteId").GetInt32());
        Assert.Equal("6b", d2.GetProperty("averageGrade").GetString());
    }

    [Fact]
    public async Task Stats_GibtGradeInDerGewünschtenSkalaAus()
    {
        var (userId, _) = await SeedAsync();
        var json = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/users/{userId}/stats?scale=uiaa");
        var day = json.GetProperty("climbingDays")[0];
        Assert.Equal(GradeConversionService.Convert("6b", "uiaa"), day.GetProperty("peakGrade").GetString());
    }
}
