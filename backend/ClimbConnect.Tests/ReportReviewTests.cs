using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>
/// Integrationstests für #224: Safety-Reports zu Gebiet, Sektor und Route werden vom Admin
/// geprüft und erst nach der Freigabe öffentlich angezeigt.
/// </summary>
public class ReportReviewTests : IClassFixture<SqliteFactory>
{
    private readonly HttpClient _client;

    public ReportReviewTests(SqliteFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task NeuerReport_IstNichtOeffentlich_VerfasserSiehtIhnAlsWartend()
    {
        var tree   = await CreateTreeAsync("Report-Wartet");
        var author = await RegisterAsync("melder1");
        var other  = await RegisterAsync("andere1");
        var id     = await CreateReportAsync(author, new { routeId = tree.RouteId, text = "Haken locker", severity = "High" });

        // Ohne Login und für andere: nichts zu sehen
        Assert.Empty(await PublicAsync($"/api/routes/{tree.RouteId}/reports", null));
        Assert.Empty(await PublicAsync($"/api/routes/{tree.RouteId}/reports", other));

        // Verfasser sieht die eigene Meldung als "wird geprüft"
        var own = Assert.Single(await PublicAsync($"/api/routes/{tree.RouteId}/reports", author));
        Assert.Equal(id, own.GetProperty("id").GetInt32());
        Assert.Equal("Pending", own.GetProperty("status").GetString());
        Assert.True(own.GetProperty("isOwn").GetBoolean());
    }

    [Fact]
    public async Task FreigegebenerReport_ErscheintBeiRouteUndGebiet_OhneVerfasser()
    {
        var admin = await AdminAsync();
        var tree  = await CreateTreeAsync("Report-Frei");
        var user  = await RegisterAsync("melder2");
        var id    = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Haken locker", severity = "High" });

        await SetStatusAsync(admin, id, "Approved");

        var atRoute = Assert.Single(await PublicAsync($"/api/routes/{tree.RouteId}/reports", null));
        Assert.Equal("Approved", atRoute.GetProperty("status").GetString());
        Assert.Equal("route", atRoute.GetProperty("target").GetProperty("type").GetString());
        Assert.False(atRoute.TryGetProperty("userId", out _));                 // kein Verfasser öffentlich

        var atArea = Assert.Single(await PublicAsync($"/api/areas/{tree.AreaId}/reports", null));
        Assert.Equal(id, atArea.GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task GebietsUndSektorWarnung_ErscheinenAuchBeiDerRoute()
    {
        var admin    = await AdminAsync();
        var tree     = await CreateTreeAsync("Report-Ebenen");
        var user     = await RegisterAsync("melder3");
        var areaRep  = await CreateReportAsync(user, new { areaId = tree.AreaId, text = "Steinschlag am Zustieg", severity = "Medium" });
        var sectRep  = await CreateReportAsync(user, new { sectorId = tree.SectorId, text = "Wespennest am Wandfuß", severity = "Low" });
        await SetStatusAsync(admin, areaRep, "Approved");
        await SetStatusAsync(admin, sectRep, "Approved");

        var atRoute = await PublicAsync($"/api/routes/{tree.RouteId}/reports", null);

        Assert.Equal(2, atRoute.Count);
        Assert.Equal("Medium", atRoute[0].GetProperty("severity").GetString());    // schwerste zuerst
        Assert.Contains(atRoute, r => r.GetProperty("target").GetProperty("type").GetString() == "sector");
    }

    [Fact]
    public async Task AbgelehnterUndBehobenerReport_SindNichtMehrSichtbar()
    {
        var admin    = await AdminAsync();
        var tree     = await CreateTreeAsync("Report-Weg");
        var user     = await RegisterAsync("melder4");
        var rejected = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Spam", severity = "Low" });
        var resolved = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Haken locker", severity = "High" });

        await SetStatusAsync(admin, rejected, "Rejected");
        await SetStatusAsync(admin, resolved, "Approved");
        await SetStatusAsync(admin, resolved, "Resolved", "Haken getauscht am 12.10.");

        Assert.Empty(await PublicAsync($"/api/routes/{tree.RouteId}/reports", user));

        var all  = await (await SendAsync(HttpMethod.Get, "/api/reports?status=Resolved", admin, null))
            .Content.ReadFromJsonAsync<JsonElement>();
        var item = all.EnumerateArray().Single(r => r.GetProperty("id").GetInt32() == resolved);
        Assert.Equal("Haken getauscht am 12.10.", item.GetProperty("resolutionNote").GetString());
        Assert.Equal(JsonValueKind.String, item.GetProperty("resolvedAtUtc").ValueKind);
    }

    [Fact]
    public async Task Admin_PasstTextSchweregradUndZuordnungAn()
    {
        var admin = await AdminAsync();
        var tree  = await CreateTreeAsync("Report-Anpassen");
        var user  = await RegisterAsync("melder5");
        var id    = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "wespen!!!", severity = "High" });

        var update = await SendAsync(HttpMethod.Put, $"/api/reports/{id}", admin, JsonContent.Create(new
        {
            text = "Wespennest am Wandfuß", severity = "Low", sectorId = tree.SectorId
        }));
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);

        var list = await (await SendAsync(HttpMethod.Get, "/api/reports?status=Pending", admin, null))
            .Content.ReadFromJsonAsync<JsonElement>();
        var item = list.EnumerateArray().Single(r => r.GetProperty("id").GetInt32() == id);
        Assert.Equal("Wespennest am Wandfuß", item.GetProperty("text").GetString());
        Assert.Equal("Low", item.GetProperty("severity").GetString());
        Assert.Equal("sector", item.GetProperty("target").GetProperty("type").GetString());
        Assert.Equal("Report-Anpassen › Report-Anpassen-Sektor", item.GetProperty("target").GetProperty("path").GetString());
        Assert.Equal(JsonValueKind.Null, item.GetProperty("routeId").ValueKind);
    }

    [Theory]
    [InlineData(false, false, false)]   // kein Ziel
    [InlineData(true, true, false)]     // zwei Ziele
    public async Task Report_OhneOderMitMehrerenZielen_Gibt400(bool area, bool sector, bool route)
    {
        var tree = await CreateTreeAsync($"Report-Ziel-{area}{sector}{route}");
        var user = await RegisterAsync($"melder-{area}{sector}{route}".ToLower());

        var response = await SendAsync(HttpMethod.Post, "/api/reports", user, JsonContent.Create(new
        {
            areaId   = area   ? tree.AreaId   : (int?)null,
            sectorId = sector ? tree.SectorId : (int?)null,
            routeId  = route  ? tree.RouteId  : (int?)null,
            text = "Test", severity = "Low"
        }));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Pruefen_NurFuerAdmin()
    {
        var tree = await CreateTreeAsync("Report-Rechte");
        var user = await RegisterAsync("melder7");
        var id   = await CreateReportAsync(user, new { routeId = tree.RouteId, text = "Test", severity = "Low" });

        var status = await SendAsync(HttpMethod.Put, $"/api/reports/{id}/status", user,
            JsonContent.Create(new { status = "Approved" }));
        var list   = await SendAsync(HttpMethod.Get, "/api/reports", user, null);
        var delete = await SendAsync(HttpMethod.Delete, $"/api/reports/{id}", user, null);

        Assert.Equal(HttpStatusCode.Forbidden, status.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, list.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, delete.StatusCode);
    }

    [Fact]
    public async Task SektorLoeschen_LoeschtSektorReports()
    {
        var admin = await AdminAsync();
        var tree  = await CreateTreeAsync("Report-Sektor-Weg");
        var user  = await RegisterAsync("melder8");
        var id    = await CreateReportAsync(user, new { sectorId = tree.SectorId, text = "Test", severity = "Low" });

        var delete = await SendAsync(HttpMethod.Delete, $"/api/sectors/{tree.SectorId}", admin, null);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        var all = await (await SendAsync(HttpMethod.Get, "/api/reports", admin, null)).Content.ReadFromJsonAsync<JsonElement>();
        Assert.DoesNotContain(all.EnumerateArray(), r => r.GetProperty("id").GetInt32() == id);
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
