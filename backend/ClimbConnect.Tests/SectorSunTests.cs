using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>Sonnenzeiten-Endpunkt und Ausrichtung am Sektor (#323).</summary>
public class SectorSunTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public SectorSunTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> AdminAsync()
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login",
            new { email = "admin@climbconnect.at", password = "Admin1234!" })).Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    /// <summary>Legt ein Gebiet (optional mit Koordinaten Linz) und einen Sektor an.</summary>
    private async Task<(HttpClient Admin, int SectorId)> CreateAsync(bool withCoordinates, int? orientation)
    {
        var admin = await AdminAsync();
        var area = await (await admin.PostAsJsonAsync("/api/areas", withCoordinates
                ? new { name = $"Sonne{Guid.NewGuid():N}"[..20], latitude = (double?)48.31, longitude = (double?)14.29 }
                : new { name = $"Sonne{Guid.NewGuid():N}"[..20], latitude = (double?)null, longitude = (double?)null }))
            .Content.ReadFromJsonAsync<JsonElement>();
        var sector = await (await admin.PostAsJsonAsync($"/api/areas/{area.GetProperty("id").GetInt32()}/sectors",
                new { name = "Wand", orientationDegrees = orientation }))
            .Content.ReadFromJsonAsync<JsonElement>();
        return (admin, sector.GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task Suedwand_LiefertZeitraeumeFuerTagSommerWinter()
    {
        var (_, id) = await CreateAsync(true, 180);

        var sun = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{id}/sun?date=2026-06-21");

        Assert.True(sun.GetProperty("available").GetBoolean());
        Assert.True(sun.GetProperty("approximate").GetBoolean());
        Assert.Equal(180, sun.GetProperty("orientation").GetInt32());
        var today = sun.GetProperty("today");
        Assert.Equal(1, today.GetArrayLength());
        Assert.Matches(@"^\d\d:\d\d$", today[0].GetProperty("from").GetString()!);
        Assert.Equal(1, sun.GetProperty("summer").GetArrayLength());
        Assert.Equal(1, sun.GetProperty("winter").GetArrayLength());
    }

    [Fact]
    public async Task Nordwand_ImWinter_KeinZeitraum()
    {
        var (_, id) = await CreateAsync(true, 0);
        var sun = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{id}/sun?date=2026-12-21");
        Assert.True(sun.GetProperty("available").GetBoolean());
        Assert.Equal(0, sun.GetProperty("today").GetArrayLength());
        Assert.Equal(2, sun.GetProperty("summer").GetArrayLength());
    }

    [Fact]
    public async Task OhneAusrichtung_NichtVerfuegbar()
    {
        var (_, id) = await CreateAsync(true, null);
        var sun = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{id}/sun");
        Assert.False(sun.GetProperty("available").GetBoolean());
        Assert.Equal(0, sun.GetProperty("today").GetArrayLength());
    }

    [Fact]
    public async Task OhneKoordinaten_NichtVerfuegbar()
    {
        var (_, id) = await CreateAsync(false, 180);
        var sun = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{id}/sun");
        Assert.False(sun.GetProperty("available").GetBoolean());
    }

    [Fact]
    public async Task UnbekannterSektor_404()
    {
        var r = await _factory.CreateClient().GetAsync("/api/sectors/999999/sun");
        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
    }

    [Fact]
    public async Task Ausrichtung_WirdGespeichertUndGeaendert()
    {
        var (admin, id) = await CreateAsync(true, 135);
        var sector = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{id}");
        Assert.Equal(135, sector.GetProperty("orientationDegrees").GetInt32());

        var r = await admin.PutAsJsonAsync($"/api/sectors/{id}", new { name = "Wand", orientationDegrees = (int?)null });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        sector = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/sectors/{id}");
        Assert.Equal(JsonValueKind.Null, sector.GetProperty("orientationDegrees").ValueKind);
    }

    [Theory]
    [InlineData(360)]
    [InlineData(-1)]
    public async Task UngueltigeAusrichtung_400(int value)
    {
        var (admin, id) = await CreateAsync(true, null);
        var r = await admin.PutAsJsonAsync($"/api/sectors/{id}", new { name = "Wand", orientationDegrees = value });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }
}
