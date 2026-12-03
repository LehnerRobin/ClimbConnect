using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace ClimbConnect.Tests;

/// <summary>
/// Integrationstests für Topos (#306): Wandfotos pro Sektor und Routenlinien.
/// Laufen gegen eine echte SQLite-Datei, weil nur dort die Kaskaden beim Löschen greifen.
/// </summary>
public class TopoTests : IClassFixture<SqliteFactory>
{
    private readonly SqliteFactory _factory;
    private readonly HttpClient _client;

    public TopoTests(SqliteFactory factory)
    {
        _factory = factory;
        _client  = factory.CreateClient();
    }

    [Fact]
    public async Task Topo_NummerntVonLinksNachRechts_MitGradUndCommunityGrad()
    {
        var admin = await AdminAsync();
        var user  = await LoginAsync("user@climbconnect.at", "User1234!");
        var tree  = await CreateSectorAsync("Topo-Liste");
        var right = await CreateRouteAsync(admin, tree.SectorId, "Rechts", "6a");
        var left  = await CreateRouteAsync(admin, tree.SectorId, "Links", "7a");
        await CreateRouteAsync(admin, tree.SectorId, "Ohne Linie", "5c");
        var topoId = await CreateTopoAsync(admin, tree.SectorId, "Hauptwand");

        await SetLineAsync(admin, right, topoId, [[0.8, 0.95], [0.75, 0.1]]);
        await SetLineAsync(admin, left,  topoId, [[0.2, 0.95], [0.25, 0.5], [0.2, 0.1]]);
        await VoteAsync(user, right, "6c");

        var response = await _client.GetAsync($"/api/sectors/{tree.SectorId}/topos");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var topos = await response.Content.ReadFromJsonAsync<JsonElement>();

        var topo = Assert.Single(topos.EnumerateArray());
        Assert.Equal("Hauptwand", topo.GetProperty("title").GetString());
        var routes = topo.GetProperty("routes").EnumerateArray().ToList();
        Assert.Equal(2, routes.Count);                                       // Route ohne Linie fehlt

        Assert.Equal(left,  routes[0].GetProperty("routeId").GetInt32());    // Einstieg x = 0.2 → Nr. 1
        Assert.Equal(1,     routes[0].GetProperty("number").GetInt32());
        Assert.Equal("7a",  routes[0].GetProperty("grade").GetString());
        Assert.Equal(JsonValueKind.Null, routes[0].GetProperty("communityGrade").ValueKind);
        Assert.Equal(3,     routes[0].GetProperty("points").GetArrayLength());

        Assert.Equal(right, routes[1].GetProperty("routeId").GetInt32());    // Einstieg x = 0.8 → Nr. 2
        Assert.Equal(2,     routes[1].GetProperty("number").GetInt32());
        Assert.Equal("6c",  routes[1].GetProperty("communityGrade").GetString());
    }

    [Fact]
    public async Task Topo_GradeInUiaaSkala()
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Uiaa");
        var route  = await CreateRouteAsync(admin, tree.SectorId, "Uiaa-Route", "6a");
        var topoId = await CreateTopoAsync(admin, tree.SectorId);
        await SetLineAsync(admin, route, topoId, [[0.5, 0.9], [0.5, 0.1]]);

        var topos = await _client.GetFromJsonAsync<JsonElement>($"/api/sectors/{tree.SectorId}/topos?scale=uiaa");

        Assert.Equal("VI", topos[0].GetProperty("routes")[0].GetProperty("grade").GetString());
    }

    [Fact]
    public async Task RoutenDetail_EnthaeltWandfotoUndLinie_BisLinieEntferntWird()
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Detail");
        var route  = await CreateRouteAsync(admin, tree.SectorId, "Detail-Route", "6b");
        var topoId = await CreateTopoAsync(admin, tree.SectorId);
        await SetLineAsync(admin, route, topoId, [[0.123456, 0.9], [0.4, 0.1]]);

        var detail = await _client.GetFromJsonAsync<JsonElement>($"/api/routes/{route}");
        Assert.Equal(topoId, detail.GetProperty("topoImageId").GetInt32());
        Assert.StartsWith("/uploads/", detail.GetProperty("topoImageUrl").GetString());
        Assert.Equal(0.1235, detail.GetProperty("topoLine")[0][0].GetDouble());   // auf 4 Stellen gerundet

        // Routenliste des Sektors zeigt das Topo-Symbol (#317)
        var listed = (await _client.GetFromJsonAsync<JsonElement>($"/api/sectors/{tree.SectorId}/routes"))
            .EnumerateArray().Single(r => r.GetProperty("id").GetInt32() == route);
        Assert.True(listed.GetProperty("hasTopoLine").GetBoolean());

        var delete = await SendAsync(HttpMethod.Delete, $"/api/routes/{route}/topo-line", admin, null);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        detail = await _client.GetFromJsonAsync<JsonElement>($"/api/routes/{route}");
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("topoImageId").ValueKind);
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("topoLine").ValueKind);
    }

    [Theory]
    [InlineData("[[0.5,0.5]]")]                 // nur ein Punkt
    [InlineData("[[0.5,0.5],[1.5,0.1]]")]       // außerhalb des Bildes
    [InlineData("[[0.5,0.5],[-0.1,0.1]]")]      // negativ
    [InlineData("[[0.5,0.5],[0.5]]")]           // Punkt mit nur einem Wert
    public async Task Linie_Ungueltig_Gibt400(string pointsJson)
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Ungueltig");
        var route  = await CreateRouteAsync(admin, tree.SectorId, "Route", "6a");
        var topoId = await CreateTopoAsync(admin, tree.SectorId);

        var points   = JsonSerializer.Deserialize<double[][]>(pointsJson);
        var response = await SendAsync(HttpMethod.Put, $"/api/routes/{route}/topo-line", admin,
            JsonContent.Create(new { topoImageId = topoId, points }));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Linie_AufWandfotoEinesAnderenSektors_Gibt400()
    {
        var admin     = await AdminAsync();
        var tree      = await CreateSectorAsync("Topo-Sektor-A");
        var other     = await CreateSectorAsync("Topo-Sektor-B");
        var route     = await CreateRouteAsync(admin, tree.SectorId, "Route A", "6a");
        var otherTopo = await CreateTopoAsync(admin, other.SectorId);

        var response = await SendAsync(HttpMethod.Put, $"/api/routes/{route}/topo-line", admin,
            JsonContent.Create(new { topoImageId = otherTopo, points = new[] { new[] { 0.5, 0.9 }, new[] { 0.5, 0.1 } } }));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Wandfoto_MitFremderUrl_Gibt400()
    {
        var admin = await AdminAsync();
        var tree  = await CreateSectorAsync("Topo-Fremd");

        var response = await SendAsync(HttpMethod.Post, $"/api/sectors/{tree.SectorId}/topos", admin,
            JsonContent.Create(new { imageUrl = "https://example.com/wand.jpg" }));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Wandfoto_AlsUserOderOhneLogin_IstVerboten()
    {
        var user  = await LoginAsync("user@climbconnect.at", "User1234!");
        var tree  = await CreateSectorAsync("Topo-Rechte");
        var image = await UploadPngAsync(user);
        var body  = new { imageUrl = image };

        var asUser = await SendAsync(HttpMethod.Post, $"/api/sectors/{tree.SectorId}/topos", user, JsonContent.Create(body));
        Assert.Equal(HttpStatusCode.Forbidden, asUser.StatusCode);

        var anonymous = await _client.PostAsJsonAsync($"/api/sectors/{tree.SectorId}/topos", body);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);

        var line = await SendAsync(HttpMethod.Put, $"/api/routes/{tree.RouteId}/topo-line", user,
            JsonContent.Create(new { topoImageId = 1, points = new[] { new[] { 0.5, 0.9 }, new[] { 0.5, 0.1 } } }));
        Assert.Equal(HttpStatusCode.Forbidden, line.StatusCode);
    }

    [Fact]
    public async Task Wandfotos_WerdenHintenAngereiht_UndLassenSichUmsortieren()
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Reihenfolge");
        var first  = await CreateTopoAsync(admin, tree.SectorId, "Links");
        var second = await CreateTopoAsync(admin, tree.SectorId, "Rechts");

        var topos = await _client.GetFromJsonAsync<JsonElement>($"/api/sectors/{tree.SectorId}/topos");
        Assert.Equal(first, topos[0].GetProperty("id").GetInt32());

        var update = await SendAsync(HttpMethod.Put, $"/api/topos/{first}", admin,
            JsonContent.Create(new { title = "Links (neu)", sortOrder = 5 }));
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);

        topos = await _client.GetFromJsonAsync<JsonElement>($"/api/sectors/{tree.SectorId}/topos");
        Assert.Equal(second, topos[0].GetProperty("id").GetInt32());
        Assert.Equal("Links (neu)", topos[1].GetProperty("title").GetString());
    }

    [Fact]
    public async Task WandfotoLoeschen_RouteBleibt_LinieUndDateiSindWeg()
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Loeschen");
        var image  = await UploadPngAsync(admin);
        var topoId = await CreateTopoAsync(admin, tree.SectorId, imageUrl: image);
        await SetLineAsync(admin, tree.RouteId, topoId, [[0.5, 0.9], [0.5, 0.1]]);

        var delete = await SendAsync(HttpMethod.Delete, $"/api/topos/{topoId}", admin, null);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        Assert.False(PhotoExists(image));
        var detail = await _client.GetFromJsonAsync<JsonElement>($"/api/routes/{tree.RouteId}");
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("topoLine").ValueKind);
    }

    [Fact]
    public async Task SektorLoeschen_LoeschtWandfotos()
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Sektor-Weg");
        var image  = await UploadPngAsync(admin);
        await CreateTopoAsync(admin, tree.SectorId, imageUrl: image);

        var delete = await SendAsync(HttpMethod.Delete, $"/api/sectors/{tree.SectorId}", admin, null);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.False(PhotoExists(image));
    }

    [Fact]
    public async Task GebietLoeschen_LoeschtWandfotos()
    {
        var admin  = await AdminAsync();
        var tree   = await CreateSectorAsync("Topo-Gebiet-Weg");
        var image  = await UploadPngAsync(admin);
        await CreateTopoAsync(admin, tree.SectorId, imageUrl: image);

        var delete = await SendAsync(HttpMethod.Delete, $"/api/areas/{tree.AreaId}", admin, null);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.False(PhotoExists(image));
    }

    [Fact]
    public async Task Topos_UnbekannterSektor_Gibt404()
    {
        var response = await _client.GetAsync("/api/sectors/999999/topos");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // Hilfsmethoden

    private bool PhotoExists(string url) =>
        File.Exists(Path.Combine(_factory.TempDir, "uploads", Path.GetFileName(url)));

    /// <summary>Legt Gebiet → Sektor → eine Route an (als Admin) und gibt die Ids zurück.</summary>
    private async Task<(int AreaId, int SectorId, int RouteId)> CreateSectorAsync(string name)
    {
        var admin = await AdminAsync();

        var area = await SendAsync(HttpMethod.Post, "/api/areas", admin, JsonContent.Create(new { name }));
        Assert.Equal(HttpStatusCode.Created, area.StatusCode);
        var areaId = (await area.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var sector = await SendAsync(HttpMethod.Post, $"/api/areas/{areaId}/sectors", admin,
            JsonContent.Create(new { name = $"{name}-Sektor" }));
        Assert.Equal(HttpStatusCode.Created, sector.StatusCode);
        var sectorId = (await sector.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var routeId = await CreateRouteAsync(admin, sectorId, $"{name}-Route", "6a");
        return (areaId, sectorId, routeId);
    }

    private async Task<int> CreateRouteAsync(string admin, int sectorId, string name, string grade)
    {
        var route = await SendAsync(HttpMethod.Post, $"/api/sectors/{sectorId}/routes", admin,
            JsonContent.Create(new { name, grade }));
        Assert.Equal(HttpStatusCode.Created, route.StatusCode);
        return (await route.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }

    private async Task<int> CreateTopoAsync(string admin, int sectorId, string? title = null, string? imageUrl = null)
    {
        imageUrl ??= await UploadPngAsync(admin);
        var response = await SendAsync(HttpMethod.Post, $"/api/sectors/{sectorId}/topos", admin,
            JsonContent.Create(new { imageUrl, title }));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }

    private async Task SetLineAsync(string admin, int routeId, int topoId, double[][] points)
    {
        var response = await SendAsync(HttpMethod.Put, $"/api/routes/{routeId}/topo-line", admin,
            JsonContent.Create(new { topoImageId = topoId, points }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private async Task VoteAsync(string user, int routeId, string subjectiveGrade)
    {
        var response = await SendAsync(HttpMethod.Post, "/api/progress", user, JsonContent.Create(new
        {
            routeId, status = "Rotpunkt", climbingStyle = "Vorstieg", attempts = 2,
            date = "2026-11-01", subjectiveGrade
        }));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private async Task<string> UploadPngAsync(string token)
    {
        byte[] png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0, 0, 0, 0, 0];
        var file = new ByteArrayContent(png);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        var upload = await SendAsync(HttpMethod.Post, "/api/upload", token,
            new MultipartFormDataContent { { file, "file", "wand.png" } });
        Assert.Equal(HttpStatusCode.OK, upload.StatusCode);
        return (await upload.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("url").GetString()!;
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
}
