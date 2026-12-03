using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>
/// #317: Routenlisten zeigen den höchsten Schweregrad freigegebener Warnungen.
/// </summary>
public class RouteListWarningTests : IClassFixture<SqliteFactory>
{
    private readonly HttpClient _client;

    public RouteListWarningTests(SqliteFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Routenliste_ZeigtHoechstenSchweregrad_NurFreigegebener()
    {
        var admin = await AdminAsync();
        var tree  = await CreateTreeAsync("Report-Liste");
        var user  = await RegisterAsync("melder317");

        async Task<JsonElement> Listed() =>
            (await _client.GetFromJsonAsync<JsonElement>($"/api/sectors/{tree.SectorId}/routes"))
                .EnumerateArray().Single(r => r.GetProperty("id").GetInt32() == tree.RouteId);

        // Wartende Meldung zählt noch nicht
        var low  = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Moos", severity = "Low" });
        var high = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Haken locker", severity = "High" });
        Assert.Equal(JsonValueKind.Null, (await Listed()).GetProperty("warningSeverity").ValueKind);
        Assert.False((await Listed()).GetProperty("hasTopoLine").GetBoolean());

        await SetStatusAsync(admin, low, "Approved");
        Assert.Equal("Low", (await Listed()).GetProperty("warningSeverity").GetString());

        await SetStatusAsync(admin, high, "Approved");
        Assert.Equal("High", (await Listed()).GetProperty("warningSeverity").GetString());

        // Auch in der Routensuche
        var search = await _client.GetFromJsonAsync<JsonElement>("/api/routes?search=Report-Liste-Route");
        Assert.Equal("High", search.GetProperty("items")[0].GetProperty("warningSeverity").GetString());

        // Behoben → kein ⚠ mehr für die hohe Warnung
        await SetStatusAsync(admin, high, "Resolved");
        Assert.Equal("Low", (await Listed()).GetProperty("warningSeverity").GetString());
    }

    // Hilfsmethoden

    private async Task<List<JsonElement>> PublicAsync(string url, string? token)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, url);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var response = await _client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).EnumerateArray().ToList();
    }

    private async Task<int> CreateReportAsync(string token, object body)
    {
        var response = await SendAsync(HttpMethod.Post, "/api/reports", token, JsonContent.Create(body));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }

    private async Task SetStatusAsync(string admin, int id, string status, string? note = null)
    {
        var response = await SendAsync(HttpMethod.Put, $"/api/reports/{id}/status", admin,
            JsonContent.Create(new { status, note }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    /// <summary>Legt Gebiet → Sektor → Route an (als Admin) und gibt die Ids zurück.</summary>
    private async Task<(int AreaId, int SectorId, int RouteId)> CreateTreeAsync(string name)
    {
        var admin = await AdminAsync();

        var area = await SendAsync(HttpMethod.Post, "/api/areas", admin, JsonContent.Create(new { name }));
        var areaId = (await area.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var sector = await SendAsync(HttpMethod.Post, $"/api/areas/{areaId}/sectors", admin,
            JsonContent.Create(new { name = $"{name}-Sektor" }));
        var sectorId = (await sector.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var route = await SendAsync(HttpMethod.Post, $"/api/sectors/{sectorId}/routes", admin,
            JsonContent.Create(new { name = $"{name}-Route", grade = "6a" }));
        var routeId = (await route.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        return (areaId, sectorId, routeId);
    }

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, string token, HttpContent? content)
    {
        var request = new HttpRequestMessage(method, url) { Content = content };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await _client.SendAsync(request);
    }

    private Task<string> AdminAsync() => LoginAsync("admin@climbconnect.at", "Admin1234!");

    private async Task<string> LoginAsync(string email, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login", new { email, password });
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!;
    }

    private async Task<string> RegisterAsync(string username)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/register",
            new { username, email = $"{username}@example.com", password = "Test1234!" });
        Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync());
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!;
    }
}
