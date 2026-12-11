using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Extensions;

namespace ClimbConnect.Tests;

/// <summary>Admin-Kennzahlen GET /api/admin/stats (#415, OpenSpec admin-dashboard).</summary>
public class AdminStatsTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AdminStatsTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new { email, password }))
            .Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    [Fact]
    public async Task OhneAdminRolle_KeineZahlen()
    {
        var anon = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.GetAsync("/api/admin/stats")).StatusCode);

        var user = await LoginAsync("user@climbconnect.at", "User1234!");
        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/admin/stats")).StatusCode);
    }

    [Fact]
    public async Task Admin_Bekommt12MonateLueckenlos()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var stats = await admin.GetFromJsonAsync<JsonElement>("/api/admin/stats");

        var months = stats.GetProperty("monthly").EnumerateArray().ToList();
        Assert.Equal(12, months.Count);
        Assert.Equal(StatsEndpoints.MonthKeys(DateTime.UtcNow).Last(), months.Last().GetProperty("month").GetString());
        Assert.True(stats.GetProperty("totals").GetProperty("users").GetInt32() >= 2);
    }

    [Fact]
    public async Task NeueBegehung_ZaehltImLaufendenMonatUndInDerTopListe()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var name = $"Stat{Guid.NewGuid():N}"[..20];
        var area = await (await admin.PostAsJsonAsync("/api/areas", new { name })).Content.ReadFromJsonAsync<JsonElement>();
        var sector = await (await admin.PostAsJsonAsync($"/api/areas/{area.GetProperty("id").GetInt32()}/sectors", new { name = "Wand" }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var route = await (await admin.PostAsJsonAsync($"/api/sectors/{sector.GetProperty("id").GetInt32()}/routes",
            new { name = "Statistikkante", grade = "6a" })).Content.ReadFromJsonAsync<JsonElement>();
        var routeId = route.GetProperty("id").GetInt32();

        var before = await admin.GetFromJsonAsync<JsonElement>("/api/admin/stats");

        // Fünf Begehungen auf derselben Route → muss in die Top 5 der Routen kommen
        var today = DateOnly.FromDateTime(DateTime.UtcNow).ToString("yyyy-MM-dd");
        for (var i = 0; i < 5; i++)
        {
            var res = await admin.PostAsJsonAsync("/api/progress",
                new { routeId, status = "Rotpunkt", climbingStyle = "Vorstieg", attempts = 1, date = today });
            Assert.True(res.IsSuccessStatusCode, await res.Content.ReadAsStringAsync());
        }

        var after = await admin.GetFromJsonAsync<JsonElement>("/api/admin/stats");
        int Ascents(JsonElement s) => s.GetProperty("totals").GetProperty("ascents").GetInt32();
        int LastMonth(JsonElement s) => s.GetProperty("monthly").EnumerateArray().Last().GetProperty("ascents").GetInt32();

        Assert.Equal(Ascents(before) + 5, Ascents(after));
        Assert.Equal(LastMonth(before) + 5, LastMonth(after));
        Assert.Contains(after.GetProperty("topRoutes").EnumerateArray(),
            r => r.GetProperty("id").GetInt32() == routeId && r.GetProperty("count").GetInt32() == 5
                 && r.GetProperty("areaName").GetString() == name);
    }

    [Fact]
    public async Task UngelesenesFeedback_ZaehltBisEsGelesenIst()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var user = await LoginAsync("user@climbconnect.at", "User1234!");
        int Unread(JsonElement s) => s.GetProperty("openWork").GetProperty("unreadFeedback").GetInt32();

        var before = Unread(await admin.GetFromJsonAsync<JsonElement>("/api/admin/stats"));
        var created = await (await user.PostAsJsonAsync("/api/feedback", new { text = "Haken 3 locker" }))
            .Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(before + 1, Unread(await admin.GetFromJsonAsync<JsonElement>("/api/admin/stats")));

        await admin.PutAsJsonAsync($"/api/feedback/{created.GetProperty("id").GetInt32()}/read", new { isRead = true });
        Assert.Equal(before, Unread(await admin.GetFromJsonAsync<JsonElement>("/api/admin/stats")));
    }

    [Fact]
    public async Task Antwort_EnthaeltKeinePersonendaten()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var json = await admin.GetStringAsync("/api/admin/stats");

        Assert.DoesNotContain("@climbconnect.at", json);
        Assert.DoesNotContain("\"username\"", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("\"email\"", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("\"userId\"", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void MonthKeys_JahreswechselUndReihenfolge()
    {
        var keys = StatsEndpoints.MonthKeys(new DateTime(2026, 1, 15, 12, 0, 0, DateTimeKind.Utc));

        Assert.Equal(12, keys.Count);
        Assert.Equal("2025-02", keys.First());
        Assert.Equal("2026-01", keys.Last());
    }

    [Fact]
    public void MonthKey_RechnetInWienerZeit()
    {
        // 31.12. 23:30 UTC ist in Wien schon der 1.1.
        Assert.Equal("2027-01", StatsEndpoints.MonthKey(new DateTime(2026, 12, 31, 23, 30, 0, DateTimeKind.Utc)));
    }

    [Fact]
    public void CountPerMonth_FuelltLueckenMitNull()
    {
        var keys = new List<string> { "2026-10", "2026-11", "2026-12" };
        var counts = StatsEndpoints.CountPerMonth([("2026-10", 2), ("2026-12", 1), ("2026-12", 3), ("2025-01", 9)], keys);

        Assert.Equal(new[] { 2, 0, 4 }, counts);
    }
}
