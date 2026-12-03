using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Favoriten im Konto (#181): lesen, hinzufügen, entfernen – nur angemeldet, nur eigene.</summary>
public class FavoriteTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public FavoriteTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private async Task<int> SeedAreaAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var area = new Area { Name = $"Favorit_{Guid.NewGuid()}" };
        db.Add(area);
        await db.SaveChangesAsync();
        return area.Id;
    }

    private static async Task<List<int>> FavoritesAsync(HttpClient c) =>
        (await c.GetFromJsonAsync<List<int>>("/api/favorites/areas"))!;

    [Fact]
    public async Task OhneLogin_Gibt401()
    {
        var client = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/favorites/areas")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PutAsync("/api/favorites/areas/1", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.DeleteAsync("/api/favorites/areas/1")).StatusCode);
    }

    [Fact]
    public async Task HinzufügenUndEntfernen_GiltFürJedesGerät()
    {
        var areaId = await SeedAreaAsync();
        var gerät1 = await LoginAsync("user@climbconnect.at", "User1234!");

        Assert.Equal(HttpStatusCode.NoContent, (await gerät1.PutAsync($"/api/favorites/areas/{areaId}", null)).StatusCode);
        // Zweimal hinzufügen schadet nicht
        Assert.Equal(HttpStatusCode.NoContent, (await gerät1.PutAsync($"/api/favorites/areas/{areaId}", null)).StatusCode);

        // Neuer Login = anderes Gerät: Favorit ist trotzdem da, genau einmal
        var gerät2 = await LoginAsync("user@climbconnect.at", "User1234!");
        Assert.Single(await FavoritesAsync(gerät2), id => id == areaId);

        Assert.Equal(HttpStatusCode.NoContent, (await gerät2.DeleteAsync($"/api/favorites/areas/{areaId}")).StatusCode);
        Assert.DoesNotContain(areaId, await FavoritesAsync(gerät1));
    }

    [Fact]
    public async Task FavoritenSindProUser()
    {
        var areaId = await SeedAreaAsync();
        var user  = await LoginAsync("user@climbconnect.at", "User1234!");
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");

        await user.PutAsync($"/api/favorites/areas/{areaId}", null);
        Assert.DoesNotContain(areaId, await FavoritesAsync(admin));
    }

    [Fact]
    public async Task UnbekanntesGebiet_Gibt404()
    {
        var user = await LoginAsync("user@climbconnect.at", "User1234!");
        Assert.Equal(HttpStatusCode.NotFound, (await user.PutAsync("/api/favorites/areas/999999", null)).StatusCode);
    }

    [Fact]
    public async Task GebietLöschen_EntferntFavorit()
    {
        var areaId = await SeedAreaAsync();
        var user  = await LoginAsync("user@climbconnect.at", "User1234!");
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        await user.PutAsync($"/api/favorites/areas/{areaId}", null);

        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/areas/{areaId}")).StatusCode);
        Assert.DoesNotContain(areaId, await FavoritesAsync(user));
    }
}
