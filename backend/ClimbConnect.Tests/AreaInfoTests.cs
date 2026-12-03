using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>Gebietsinfos: Zustieg, Parken, Ausrichtung, Fels, beste Jahreszeit (#349).</summary>
public class AreaInfoTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AreaInfoTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> AdminAsync()
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login",
            new { email = "admin@climbconnect.at", password = "Admin1234!" })).Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    [Fact]
    public async Task Infos_WerdenGespeichertUndAngezeigt()
    {
        var admin = await AdminAsync();
        var created = await (await admin.PostAsJsonAsync("/api/areas", new
        {
            name = "Infowand", approach = "  15 min vom Parkplatz  ", parking = "Wanderparkplatz",
            orientation = "Süd – Sonne ab Mittag", rock = "Kalk", bestSeason = "Frühling und Herbst"
        })).Content.ReadFromJsonAsync<JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        var area = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{id}");
        Assert.Equal("15 min vom Parkplatz", area.GetProperty("approach").GetString());
        Assert.Equal("Wanderparkplatz", area.GetProperty("parking").GetString());
        Assert.Equal("Süd – Sonne ab Mittag", area.GetProperty("orientation").GetString());
        Assert.Equal("Kalk", area.GetProperty("rock").GetString());
        Assert.Equal("Frühling und Herbst", area.GetProperty("bestSeason").GetString());

        // Bearbeiten: leerer Text löscht die Info
        var response = await admin.PutAsJsonAsync($"/api/areas/{id}", new { name = "Infowand", rock = "Kalk", parking = "   " });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        area = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{id}");
        Assert.Equal(JsonValueKind.Null, area.GetProperty("parking").ValueKind);
        Assert.Equal(JsonValueKind.Null, area.GetProperty("approach").ValueKind);
        Assert.Equal("Kalk", area.GetProperty("rock").GetString());
    }

    [Fact]
    public async Task ZuLangeInfo_Gibt400()
    {
        var admin = await AdminAsync();
        var response = await admin.PostAsJsonAsync("/api/areas", new { name = "Zulang", rock = new string('x', 201) });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
