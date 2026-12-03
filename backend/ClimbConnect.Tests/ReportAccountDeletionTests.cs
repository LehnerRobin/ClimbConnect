using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>
/// #316: Konto löschen – freigegebene Warnungen bleiben ohne Bezug zur Person, wartende und abgelehnte verschwinden.
/// </summary>
public class ReportAccountDeletionTests : IClassFixture<SqliteFactory>
{
    private readonly HttpClient _client;

    public ReportAccountDeletionTests(SqliteFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task KontoGeloescht_FreigegebeneWarnungBleibt_WartendeVerschwindet()
    {
        var admin = await AdminAsync();
        var tree  = await CreateTreeAsync("Report-Konto");
        var user  = await RegisterAsync("melder316");
        var approved = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Haken locker", severity = "High" });
        var pending  = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Noch ungeprüft", severity = "Low" });
        var rejected = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Kein Problem", severity = "Low" });
        await SetStatusAsync(admin, approved, "Approved");
        await SetStatusAsync(admin, rejected, "Rejected");

        var delete = await SendAsync(HttpMethod.Delete, "/api/users/me", user,
            JsonContent.Create(new { password = "Test1234!" }));
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        // Öffentlich weiter sichtbar
        var shown = Assert.Single(await PublicAsync($"/api/routes/{tree.RouteId}/reports", null));
        Assert.Equal(approved, shown.GetProperty("id").GetInt32());

        // Admin: Warnung ohne Verfasser, die anderen sind weg
        var all = (await (await SendAsync(HttpMethod.Get, "/api/reports", admin, null)).Content.ReadFromJsonAsync<JsonElement>())
            .EnumerateArray().ToList();
        var kept = Assert.Single(all, r => r.GetProperty("id").GetInt32() == approved);
        Assert.Equal(JsonValueKind.Null, kept.GetProperty("userId").ValueKind);
        Assert.Equal(JsonValueKind.Null, kept.GetProperty("user").ValueKind);
        Assert.DoesNotContain(all, r => r.GetProperty("id").GetInt32() is var id && (id == pending || id == rejected));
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
