using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Grad-Pyramide, Begehungsarten und offene Projekte im Profil (#356).</summary>
public class GradePyramidTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public GradePyramidTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<int> SeedAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var user = new User { Email = $"{Guid.NewGuid()}@test.at", Username = $"pyr_{Guid.NewGuid():N}"[..20] };
        var area = new Area { Name = $"Pyramide_{Guid.NewGuid()}" };
        db.AddRange(user, area);
        await db.SaveChangesAsync();
        var sector = new Sector { AreaId = area.Id, Name = "S" };
        db.Add(sector);
        await db.SaveChangesAsync();

        Route R(string name, string grade) => new() { SectorId = sector.Id, Name = name, Grade = grade };
        var a = R("A", "6a"); var b = R("B", "6a"); var c = R("C", "6b");
        var p1 = R("Projekt offen", "7a"); var p2 = R("Projekt erledigt", "6c");
        db.AddRange(a, b, c, p1, p2);
        await db.SaveChangesAsync();

        Progress P(Route r, string status, int day, int attempts = 1) =>
            new() { UserId = user.Id, RouteId = r.Id, Status = status, ClimbingStyle = "Vorstieg", Attempts = attempts, Date = new DateOnly(2026, 6, day) };
        db.AddRange(
            P(a, "Rotpunkt", 1), P(a, "Onsight", 2),      // A zählt einmal, als Onsight
            P(b, "Flash", 1),
            P(c, "Rotpunkt", 3),
            P(p1, "Projekt", 4, 3), P(p1, "Projekt", 9, 2),  // offen, 5 Versuche
            P(p2, "Projekt", 5), P(p2, "Rotpunkt", 6));     // erledigt → kein offenes Projekt mehr
        await db.SaveChangesAsync();
        return user.Id;
    }

    [Fact]
    public async Task Pyramide_ZähltRoutenMitBesterBegehung_SchwersterGradOben()
    {
        var userId = await SeedAsync();
        var json = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/users/{userId}/stats");

        var pyramid = json.GetProperty("gradePyramid").EnumerateArray().ToList();
        Assert.Equal(new[] { "6c", "6b", "6a" }, pyramid.Select(g => g.GetProperty("grade").GetString()));
        var sixA = pyramid[2];
        Assert.Equal(2, sixA.GetProperty("total").GetInt32());
        Assert.Equal(1, sixA.GetProperty("onsight").GetInt32());
        Assert.Equal(1, sixA.GetProperty("flash").GetInt32());
        Assert.Equal(0, sixA.GetProperty("redpoint").GetInt32());

        var split = json.GetProperty("styleSplit");
        Assert.Equal(1, split.GetProperty("onsight").GetInt32());
        Assert.Equal(1, split.GetProperty("flash").GetInt32());
        Assert.Equal(2, split.GetProperty("redpoint").GetInt32());
    }

    [Fact]
    public async Task OffeneProjekte_OhneSchonGekletterte_MitVersuchen()
    {
        var userId = await SeedAsync();
        var json = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/users/{userId}/stats");

        var open = json.GetProperty("projectRoutes").EnumerateArray().ToList();
        var only = Assert.Single(open);
        Assert.Equal("Projekt offen", only.GetProperty("routeName").GetString());
        Assert.Equal(5, only.GetProperty("attempts").GetInt32());
        Assert.Equal("2026-06-09", only.GetProperty("lastTried").GetString());
    }

    [Fact]
    public async Task Pyramide_InUiaaSkala()
    {
        var userId = await SeedAsync();
        var json = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/users/{userId}/stats?scale=uiaa");
        var grades = json.GetProperty("gradePyramid").EnumerateArray().Select(g => g.GetProperty("grade").GetString()).ToList();
        Assert.DoesNotContain("6a", grades);
        Assert.Equal(4, json.GetProperty("gradePyramid").EnumerateArray().Sum(g => g.GetProperty("total").GetInt32()));
    }
}
