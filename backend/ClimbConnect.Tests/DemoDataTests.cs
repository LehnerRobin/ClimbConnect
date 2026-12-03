using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;

namespace ClimbConnect.Tests;

/// <summary>
/// #315: Erfundene Beispiel-Gebiete gibt es nur lokal/in Tests und lassen sich auf der Live-Seite
/// gezielt entfernen – eigene Daten des Teams bleiben dabei stehen.
/// </summary>
public class DemoDataTests : IClassFixture<SqliteFactory>
{
    private readonly HttpClient _client;

    public DemoDataTests(SqliteFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Entfernen_LoeschtErfundenes_BehaeltEigeneDaten()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var user  = await LoginAsync("user@climbconnect.at", "User1234!");

        // Eigene Route des Teams in einem Beispiel-Sektor der Sandwand
        var sandwand = await FindAreaAsync("Sandwand");
        var sectors  = await _client.GetFromJsonAsync<JsonElement>($"/api/areas/{sandwand}/sectors");
        var hauptwand = sectors.EnumerateArray().First(s => s.GetProperty("name").GetString() == "Hauptwand").GetProperty("id").GetInt32();
        var ownRoute = await SendAsync(HttpMethod.Post, $"/api/sectors/{hauptwand}/routes", admin,
            JsonContent.Create(new { name = "Echte Route", grade = "6a" }));
        Assert.Equal(HttpStatusCode.Created, ownRoute.StatusCode);
        var ownRouteId = (await ownRoute.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        // Eine Begehung auf einer erfundenen Route – muss in der Vorschau auftauchen
        var demoRoute = (await _client.GetFromJsonAsync<JsonElement>($"/api/sectors/{hauptwand}/routes"))
            .EnumerateArray().First(r => r.GetProperty("name").GetString() == "Fingerkante").GetProperty("id").GetInt32();
        var progress = await SendAsync(HttpMethod.Post, "/api/progress", user, JsonContent.Create(new
        {
            routeId = demoRoute, status = "Rotpunkt", climbingStyle = "Vorstieg", attempts = 2, date = "2026-11-01"
        }));
        Assert.Equal(HttpStatusCode.Created, progress.StatusCode);

        // Vorschau ändert nichts
        var preview = await (await SendAsync(HttpMethod.Get, "/api/admin/demo-data", admin, null))
            .Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(3, preview.GetProperty("areas").GetInt32());              // Sandwand bleibt
        Assert.Equal(1, preview.GetProperty("progresses").GetInt32());
        Assert.Contains("Sandwand", preview.GetProperty("keptAreaNames").EnumerateArray().Select(n => n.GetString()));
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync($"/api/routes/{demoRoute}")).StatusCode);

        // Löschen
        var remove = await SendAsync(HttpMethod.Delete, "/api/admin/demo-data", admin, null);
        Assert.Equal(HttpStatusCode.OK, remove.StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/routes/{demoRoute}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync($"/api/routes/{ownRouteId}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync($"/api/areas/{sandwand}")).StatusCode);
        Assert.Null(await FindAreaOrNullAsync("Steinwandklamm"));

        // Zweiter Lauf findet nichts mehr außer dem behaltenen Gebiet
        var again = await (await SendAsync(HttpMethod.Get, "/api/admin/demo-data", admin, null))
            .Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, again.GetProperty("routes").GetInt32());
        Assert.Equal(0, again.GetProperty("areas").GetInt32());
    }

    [Fact]
    public async Task Beispieldaten_NurFuerAdmin()
    {
        var user = await LoginAsync("user@climbconnect.at", "User1234!");

        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(HttpMethod.Get, "/api/admin/demo-data", user, null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(HttpMethod.Delete, "/api/admin/demo-data", user, null)).StatusCode);
    }

    [Fact]
    public async Task ProductionSeed_LegtKeineBeispielGebieteAn()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase($"seed-{Guid.NewGuid()}").Options;
        await using var db = new AppDbContext(options);
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Seed:AdminPassword"] = "EinSicheresPasswort!" })
            .Build();

        await SeedData.InitAsync(db, new ProductionEnvironment(), config);

        Assert.Equal(1, await db.Users.CountAsync());
        Assert.Equal(0, await db.Areas.CountAsync());
        Assert.Equal(0, await db.Routes.CountAsync());
    }

    /// <summary>Minimale Umgebung „Production" für den Seed-Test.</summary>
    private sealed class ProductionEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = Environments.Production;
        public string ApplicationName { get; set; } = "ClimbConnect.Tests";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    // Hilfsmethoden

    private async Task<int> FindAreaAsync(string name) =>
        await FindAreaOrNullAsync(name) ?? throw new InvalidOperationException($"Gebiet {name} fehlt");

    private async Task<int?> FindAreaOrNullAsync(string name)
    {
        var page = await _client.GetFromJsonAsync<JsonElement>($"/api/areas?search={Uri.EscapeDataString(name)}&pageSize=100");
        return page.GetProperty("items").EnumerateArray()
            .Where(a => a.GetProperty("name").GetString() == name)
            .Select(a => (int?)a.GetProperty("id").GetInt32())
            .FirstOrDefault();
    }

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, string token, HttpContent? content)
    {
        var request = new HttpRequestMessage(method, url) { Content = content };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await _client.SendAsync(request);
    }

    private async Task<string> LoginAsync(string email, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login", new { email, password });
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!;
    }
}
