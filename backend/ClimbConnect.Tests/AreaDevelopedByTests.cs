using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>Erschließer pro Gebiet (#318) – Szenarien aus dem OpenSpec-Change gebiet-erschliesser.</summary>
public class AreaDevelopedByTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AreaDevelopedByTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new { email, password }))
            .Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    private Task<HttpClient> AdminAsync() => LoginAsync("admin@climbconnect.at", "Admin1234!");

    private async Task<JsonElement> GetAreaAsync(int id) =>
        await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{id}");

    [Fact]
    public async Task Erschliesser_WirdGespeichertUndOeffentlichAngezeigt()
    {
        var admin = await AdminAsync();
        var created = await (await admin.PostAsJsonAsync("/api/areas",
            new { name = $"Erschl{Guid.NewGuid():N}"[..20], developedBy = "  Alpenverein Linz  " }))
            .Content.ReadFromJsonAsync<JsonElement>();

        var area = await GetAreaAsync(created.GetProperty("id").GetInt32());
        Assert.Equal("Alpenverein Linz", area.GetProperty("developedBy").GetString());
    }

    [Fact]
    public async Task LeereEingabe_EntferntAngabe()
    {
        var admin = await AdminAsync();
        var name = $"Leer{Guid.NewGuid():N}"[..20];
        var id = (await (await admin.PostAsJsonAsync("/api/areas", new { name, developedBy = "Max Muster" }))
            .Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var response = await admin.PutAsJsonAsync($"/api/areas/{id}", new { name, developedBy = "   " });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(JsonValueKind.Null, (await GetAreaAsync(id)).GetProperty("developedBy").ValueKind);
    }

    [Fact]
    public async Task ZuLang_Gibt400()
    {
        var admin = await AdminAsync();
        var response = await admin.PostAsJsonAsync("/api/areas", new { name = "Zulang318", developedBy = new string('x', 301) });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task NurAdmins_DuerfenEintragen()
    {
        var user = await LoginAsync("user@climbconnect.at", "User1234!");
        var response = await user.PostAsJsonAsync("/api/areas", new { name = "Fremd318", developedBy = "Ich" });
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
