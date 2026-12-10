using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Anmeldung auffrischen (#442): neues Token mit der aktuellen Rolle aus der Datenbank.</summary>
public class RefreshSessionTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;
    private readonly HttpClient _client;

    public RefreshSessionTests(ClimbConnectFactory factory)
    {
        _factory = factory;
        _client  = factory.CreateClient();
    }

    /// <summary>Registriert ein Konto und gibt Adresse und Login-Token zurück.</summary>
    private async Task<(string Email, string Token)> RegisterAsync()
    {
        var email = $"rf_{Guid.NewGuid():N}@example.at";
        var r = await _client.PostAsJsonAsync("/api/auth/register",
            new { username = $"r{Guid.NewGuid():N}"[..20], email, password = "Passwort123!" });
        var token = (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!;
        return (email, token);
    }

    private Task<HttpResponseMessage> RefreshAsync(string? token)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/refresh");
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return _client.SendAsync(request);
    }

    private static string RoleIn(string jwt) =>
        new JwtSecurityTokenHandler().ReadJwtToken(jwt).Claims
            .First(c => c.Type is "role" or "http://schemas.microsoft.com/ws/2008/06/identity/claims/role").Value;

    [Fact]
    public async Task NeuVergebeneAdminRolle_StehtImNeuenToken()
    {
        var (email, token) = await RegisterAsync();
        Assert.Equal("user", RoleIn(token));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Users.SingleAsync(u => u.Email == email)).Role = "admin";
            await db.SaveChangesAsync();
        }

        var r = await RefreshAsync(token);
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var body = await r.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("admin", body.GetProperty("role").GetString());
        Assert.Equal("admin", RoleIn(body.GetProperty("token").GetString()!));
    }

    [Fact]
    public async Task OhneAnmeldung_401()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(null)).StatusCode);
    }

    [Fact]
    public async Task GeloeschtesKonto_401()
    {
        var (email, token) = await RegisterAsync();
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Users.Remove(await db.Users.SingleAsync(u => u.Email == email));
            await db.SaveChangesAsync();
        }
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(token)).StatusCode);
    }
}
