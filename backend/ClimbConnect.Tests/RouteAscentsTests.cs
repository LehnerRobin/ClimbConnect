using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Services;

namespace ClimbConnect.Tests;

/// <summary>Begehungen pro Route, „beliebt“ und Klassiker (#412, OpenSpec routen-begehungen).</summary>
public class RouteAscentsTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public RouteAscentsTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new { email, password }))
            .Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    /// <summary>Neues Gebiet mit einem Sektor und Routen; liefert (AreaId, SectorId, RouteIds).</summary>
    private static async Task<(int AreaId, int SectorId, List<int> RouteIds)> TreeAsync(HttpClient admin, int routeCount)
    {
        var area = await (await admin.PostAsJsonAsync("/api/areas", new { name = $"Beg{Guid.NewGuid():N}"[..20] }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var areaId = area.GetProperty("id").GetInt32();
        var sector = await (await admin.PostAsJsonAsync($"/api/areas/{areaId}/sectors", new { name = "Wand" }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var sectorId = sector.GetProperty("id").GetInt32();
        var ids = new List<int>();
        for (var i = 0; i < routeCount; i++)
        {
            var route = await (await admin.PostAsJsonAsync($"/api/sectors/{sectorId}/routes", new { name = $"Route {i}", grade = "6a" }))
                .Content.ReadFromJsonAsync<JsonElement>();
            ids.Add(route.GetProperty("id").GetInt32());
        }
        return (areaId, sectorId, ids);
    }

    private static async Task<int> LogAsync(HttpClient client, int routeId, string status, string date)
    {
        var res = await client.PostAsJsonAsync("/api/progress",
            new { routeId, status, climbingStyle = "Vorstieg", attempts = 1, date });
        Assert.True(res.IsSuccessStatusCode, await res.Content.ReadAsStringAsync());
        return (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }

    [Fact]
    public async Task Route_ZaehltNurGeschaffteBegehungen_UndLetztesDatum()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (_, _, ids) = await TreeAsync(admin, 1);
        var routeId = ids[0];

        await LogAsync(admin, routeId, "Rotpunkt", "2026-10-01");
        var last = await LogAsync(admin, routeId, "Flash", "2026-11-03");
        await LogAsync(admin, routeId, "Projekt", "2026-12-01");   // zählt nicht

        var anon = _factory.CreateClient();
        var route = await anon.GetFromJsonAsync<JsonElement>($"/api/routes/{routeId}");
        Assert.Equal(2, route.GetProperty("ascentCount").GetInt32());
        Assert.Equal("2026-11-03", route.GetProperty("lastAscentDate").GetString());

        // Löschen senkt die Zahl, Datum aus den restlichen Einträgen
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/progress/{last}")).StatusCode);
        route = await anon.GetFromJsonAsync<JsonElement>($"/api/routes/{routeId}");
        Assert.Equal(1, route.GetProperty("ascentCount").GetInt32());
        Assert.Equal("2026-10-01", route.GetProperty("lastAscentDate").GetString());
    }

    [Fact]
    public async Task RouteOhneBegehung_NullOhneDatum_UndKeinePersonendaten()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (_, _, ids) = await TreeAsync(admin, 1);

        var json = await _factory.CreateClient().GetStringAsync($"/api/routes/{ids[0]}");
        var route = JsonDocument.Parse(json).RootElement;

        Assert.Equal(0, route.GetProperty("ascentCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, route.GetProperty("lastAscentDate").ValueKind);
        Assert.DoesNotContain("userId", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("username", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Sektorliste_MarkiertTop3AbDreiBegehungen()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (areaId, sectorId, ids) = await TreeAsync(admin, 5);
        var counts = new[] { 9, 7, 5, 4, 1 };
        for (var r = 0; r < ids.Count; r++)
            for (var i = 0; i < counts[r]; i++)
                await LogAsync(admin, ids[r], "Rotpunkt", "2026-11-01");

        var list = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{sectorId}/routes");
        var popular = list.EnumerateArray().Where(r => r.GetProperty("popular").GetBoolean())
            .Select(r => r.GetProperty("id").GetInt32()).OrderBy(x => x);
        Assert.Equal(ids.Take(3).OrderBy(x => x), popular);
        Assert.Equal(4, list.EnumerateArray().Single(r => r.GetProperty("id").GetInt32() == ids[3]).GetProperty("ascentCount").GetInt32());

        // Klassiker des Gebiets in absteigender Reihenfolge
        var classics = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{areaId}/classics?scale=uiaa");
        Assert.Equal(ids.Take(3), classics.EnumerateArray().Select(c => c.GetProperty("id").GetInt32()));
        Assert.Equal(9, classics[0].GetProperty("ascentCount").GetInt32());
        Assert.Equal("Wand", classics[0].GetProperty("sectorName").GetString());
    }

    [Fact]
    public async Task Klassiker_LeerOhneGenugBegehungen_404BeiUnbekanntemGebiet()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var (areaId, _, ids) = await TreeAsync(admin, 1);
        await LogAsync(admin, ids[0], "Onsight", "2026-11-01");

        var anon = _factory.CreateClient();
        var classics = await anon.GetFromJsonAsync<JsonElement>($"/api/areas/{areaId}/classics");
        Assert.Equal(0, classics.GetArrayLength());
        Assert.Equal(HttpStatusCode.NotFound, (await anon.GetAsync("/api/areas/999999/classics")).StatusCode);
    }

    [Fact]
    public void TopRouteIds_SchwelleGleichstandUndMaximum()
    {
        var ascents = new Dictionary<int, RouteAscents>
        {
            [1] = new(5, new DateOnly(2026, 1, 1)),
            [2] = new(5, new DateOnly(2026, 6, 1)),   // gleich viele, aber jünger → vor Route 1
            [3] = new(8, new DateOnly(2025, 1, 1)),
            [4] = new(3, new DateOnly(2026, 1, 1)),   // nur Platz 4
            [5] = new(2, new DateOnly(2026, 12, 1))   // unter der Schwelle
        };

        Assert.Equal(new[] { 3, 2, 1 }, AscentStats.TopRouteIds(ascents));
        Assert.Empty(AscentStats.TopRouteIds(new Dictionary<int, RouteAscents> { [5] = ascents[5] }));
    }
}
