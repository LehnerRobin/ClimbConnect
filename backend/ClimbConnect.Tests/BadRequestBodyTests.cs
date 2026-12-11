using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>
/// Fehlender oder kaputter Request-Body (#459): Das Backend antwortet mit 400 und einer
/// verständlichen Meldung statt mit „500 Serverfehler“.
/// </summary>
public class BadRequestBodyTests : IClassFixture<ClimbConnectFactory>
{
    private readonly HttpClient _client;

    public BadRequestBodyTests(ClimbConnectFactory factory) => _client = factory.CreateClient();

    /// <summary>Schickt einen POST mit dem angegebenen Body (oder ganz ohne).</summary>
    private Task<HttpResponseMessage> PostRawAsync(string url, string? body) =>
        _client.PostAsync(url, body is null ? null : new StringContent(body, Encoding.UTF8, "application/json"));

    /// <summary>Konto löschen ohne Body (so wurde der Fehler gefunden).</summary>
    [Fact]
    public async Task KontoLoeschenOhneBody_Gibt400()
    {
        var reg = await _client.PostAsJsonAsync("/api/auth/register",
            new { username = $"b{Guid.NewGuid():N}"[..20], email = $"b_{Guid.NewGuid():N}@example.at", password = "Passwort123!" });
        var token = (await reg.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString();
        var request = new HttpRequestMessage(HttpMethod.Delete, "/api/users/me");
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var r = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        var json = await r.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains("Anfrage", json.GetProperty("error").GetString());
    }

    [Theory]
    [InlineData(null)]              // gar kein Body
    [InlineData("{ kaputt")]        // ungültiges JSON
    [InlineData("\"nur Text\"")]    // falscher Typ
    public async Task KaputterBody_Gibt400MitMeldung(string? body)
    {
        var r = await PostRawAsync("/api/auth/login", body);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        var json = await r.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains("Anfrage", json.GetProperty("error").GetString());
    }
}
