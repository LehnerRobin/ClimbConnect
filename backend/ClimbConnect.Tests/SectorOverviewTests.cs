using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>Gebiets-Explorer: Sektorfläche auf dem Gebietsfoto und Reihenfolge (#370).</summary>
public class SectorOverviewTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public SectorOverviewTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new { email, password }))
            .Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    private static async Task<int> IdAsync(HttpResponseMessage r) =>
        (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

    [Fact]
    public async Task Fläche_UndReihenfolge_WerdenGespeichert()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var areaId = await IdAsync(await admin.PostAsJsonAsync("/api/areas", new { name = $"Explorer_{Guid.NewGuid():N}" }));
        var a = await IdAsync(await admin.PostAsJsonAsync($"/api/areas/{areaId}/sectors", new { name = "A-Wand" }));
        var b = await IdAsync(await admin.PostAsJsonAsync($"/api/areas/{areaId}/sectors", new { name = "B-Wand" }));

        // B soll links stehen, A rechts
        var poly = new[] { new[] { 0.1, 0.2 }, new[] { 0.45, 0.2 }, new[] { 0.4, 0.9 } };
        Assert.Equal(HttpStatusCode.OK, (await admin.PutAsJsonAsync($"/api/sectors/{b}/overview", new { points = poly, position = 1 })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await admin.PutAsJsonAsync($"/api/sectors/{a}/overview", new { points = (double[][]?)null, position = 2 })).StatusCode);

        var sectors = (await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{areaId}/sectors"))
            .EnumerateArray().ToList();
        Assert.Equal(new[] { "B-Wand", "A-Wand" }, sectors.Select(s => s.GetProperty("name").GetString()));
        Assert.Equal(3, sectors[0].GetProperty("overview").GetArrayLength());
        Assert.Equal(0.45, sectors[0].GetProperty("overview")[1][0].GetDouble());
        Assert.Equal(JsonValueKind.Null, sectors[1].GetProperty("overview").ValueKind);
        Assert.False(sectors[0].TryGetProperty("overviewArea", out _));
    }

    [Fact]
    public async Task UngültigeFläche_Gibt400_UndNurAdmin()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var areaId = await IdAsync(await admin.PostAsJsonAsync("/api/areas", new { name = $"Explorer_{Guid.NewGuid():N}" }));
        var s = await IdAsync(await admin.PostAsJsonAsync($"/api/areas/{areaId}/sectors", new { name = "S" }));

        var twoPoints = new[] { new[] { 0.1, 0.2 }, new[] { 0.5, 0.5 } };
        var outside   = new[] { new[] { 0.1, 0.2 }, new[] { 1.5, 0.5 }, new[] { 0.2, 0.9 } };
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.PutAsJsonAsync($"/api/sectors/{s}/overview", new { points = twoPoints })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.PutAsJsonAsync($"/api/sectors/{s}/overview", new { points = outside })).StatusCode);

        var user = await LoginAsync("user@climbconnect.at", "User1234!");
        Assert.Equal(HttpStatusCode.Forbidden, (await user.PutAsJsonAsync($"/api/sectors/{s}/overview", new { position = 3 })).StatusCode);
    }
}
