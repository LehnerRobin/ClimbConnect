using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Extensions;

namespace ClimbConnect.Tests;

/// <summary>Admin-Gebietsübersicht mit fehlenden Infos (#463, OpenSpec admin-bedienung).</summary>
public class AdminAreaOverviewTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AdminAreaOverviewTests(ClimbConnectFactory factory) => _factory = factory;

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
    public async Task NeuesLeeresGebiet_ZeigtAlleFehlendenInfos()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var name = $"Leer{Guid.NewGuid():N}"[..20];
        await admin.PostAsJsonAsync("/api/areas", new { name });

        var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/areas/overview");
        var area = list.EnumerateArray().Single(a => a.GetProperty("name").GetString() == name);

        Assert.Equal(0, area.GetProperty("sectorCount").GetInt32());
        Assert.Equal(0, area.GetProperty("routeCount").GetInt32());
        Assert.Equal(new[] { "coordinates", "sectors", "approach", "developedBy", "image" },
            area.GetProperty("missing").EnumerateArray().Select(m => m.GetString()));
    }

    [Fact]
    public async Task GebietMitSektorUndRouten_ZaehltRichtig()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var name = $"Voll{Guid.NewGuid():N}"[..20];
        var area = await (await admin.PostAsJsonAsync("/api/areas",
            new { name, latitude = 47.86, longitude = 13.83, approach = "10 min", developedBy = "AV", imageUrl = "https://x.at/a.jpg" }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var sector = await (await admin.PostAsJsonAsync($"/api/areas/{area.GetProperty("id").GetInt32()}/sectors",
            new { name = "Hauptwand" }))
            .Content.ReadFromJsonAsync<JsonElement>();
        foreach (var r in new[] { "Eins", "Zwei" })
            await admin.PostAsJsonAsync($"/api/sectors/{sector.GetProperty("id").GetInt32()}/routes", new { name = r, grade = "6a" });

        var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/areas/overview");
        var row = list.EnumerateArray().Single(a => a.GetProperty("name").GetString() == name);

        Assert.Equal(1, row.GetProperty("sectorCount").GetInt32());
        Assert.Equal(2, row.GetProperty("routeCount").GetInt32());
        Assert.Empty(row.GetProperty("missing").EnumerateArray());
    }

    [Fact]
    public async Task NormalerUser_Bekommt403()
    {
        var user = await LoginAsync("user@climbconnect.at", "User1234!");

        var r = await user.GetAsync("/api/admin/areas/overview");

        Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode);
    }

    [Fact]
    public void FehlendeInfos_InFesterReihenfolge()
    {
        Assert.Equal(new[] { "sectors", "image" }, AreaEndpoints.MissingInfos(true, false, true, true, false));
    }
}
