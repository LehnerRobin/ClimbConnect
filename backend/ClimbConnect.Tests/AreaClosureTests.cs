using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;

namespace ClimbConnect.Tests;

/// <summary>Gebietssperre mit Grund und Zeitraum (#350).</summary>
public class AreaClosureTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AreaClosureTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> AdminAsync()
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login",
            new { email = "admin@climbconnect.at", password = "Admin1234!" })).Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    private static string Day(int offset) => AppTime.TodayInVienna().AddDays(offset).ToString("yyyy-MM-dd");

    private async Task<JsonElement> ListEntryAsync(string name) =>
        (await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas?search={name}&pageSize=100"))
            .GetProperty("items").EnumerateArray().Single(a => a.GetProperty("name").GetString() == name);

    [Fact]
    public void IsClosedOn_BeachtetZeitraum()
    {
        var area = new Area { ClosureReason = "Vogelschutz", ClosedFrom = new DateOnly(2026, 4, 1), ClosedUntil = new DateOnly(2026, 7, 31) };
        Assert.False(area.IsClosedOn(new DateOnly(2026, 3, 31)));
        Assert.True(area.IsClosedOn(new DateOnly(2026, 4, 1)));
        Assert.True(area.IsClosedOn(new DateOnly(2026, 7, 31)));
        Assert.False(area.IsClosedOn(new DateOnly(2026, 8, 1)));
        Assert.True(new Area { ClosureReason = "Steinschlag" }.IsClosedOn(new DateOnly(2030, 1, 1)));
        Assert.False(new Area { ClosedUntil = new DateOnly(2030, 1, 1) }.IsClosedOn(new DateOnly(2026, 1, 1)));
    }

    [Fact]
    public async Task AktiveSperre_InListeMarkiert_AbgelaufeneNicht()
    {
        var admin = await AdminAsync();
        var tag = Guid.NewGuid().ToString("N")[..8];
        await admin.PostAsJsonAsync("/api/areas", new { name = $"Zu{tag}", closureReason = "Vogelschutz", closedUntil = Day(10) });
        await admin.PostAsJsonAsync("/api/areas", new { name = $"Vorbei{tag}", closureReason = "Jagd", closedFrom = Day(-20), closedUntil = Day(-1) });
        await admin.PostAsJsonAsync("/api/areas", new { name = $"Bald{tag}", closureReason = "Bauarbeiten", closedFrom = Day(3) });

        var zu = await ListEntryAsync($"Zu{tag}");
        Assert.True(zu.GetProperty("isClosed").GetBoolean());
        Assert.Equal("Vogelschutz", zu.GetProperty("closureReason").GetString());
        Assert.Equal(Day(10), zu.GetProperty("closedUntil").GetString());
        Assert.False((await ListEntryAsync($"Vorbei{tag}")).GetProperty("isClosed").GetBoolean());
        Assert.False((await ListEntryAsync($"Bald{tag}")).GetProperty("isClosed").GetBoolean());
    }

    [Fact]
    public async Task SperreAufheben_UndUngültigeAngaben()
    {
        var admin = await AdminAsync();
        var created = await (await admin.PostAsJsonAsync("/api/areas", new { name = "Sperrtest", closureReason = "Steinschlag" }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.BadRequest,
            (await admin.PutAsJsonAsync($"/api/areas/{id}", new { name = "Sperrtest", closedUntil = Day(5) })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await admin.PutAsJsonAsync($"/api/areas/{id}", new { name = "Sperrtest", closureReason = "X", closedFrom = Day(5), closedUntil = Day(1) })).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await admin.PutAsJsonAsync($"/api/areas/{id}", new { name = "Sperrtest" })).StatusCode);
        var area = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{id}");
        Assert.Equal(JsonValueKind.Null, area.GetProperty("closureReason").ValueKind);
    }
}
