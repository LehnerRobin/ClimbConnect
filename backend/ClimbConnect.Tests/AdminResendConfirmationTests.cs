using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Unbestätigte Konten im Admin-Bereich (#469, OpenSpec admin-bedienung).</summary>
public class AdminResendConfirmationTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AdminResendConfirmationTests(ClimbConnectFactory factory) => _factory = factory;

    private async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new { email, password }))
            .Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", login.GetProperty("token").GetString());
        return client;
    }

    /// <summary>Legt ein Konto an und markiert es in der Datenbank als unbestätigt.</summary>
    private async Task<(int Id, string Email)> UnconfirmedUserAsync()
    {
        var email = $"ub_{Guid.NewGuid():N}@example.at";
        await _factory.CreateClient().PostAsJsonAsync("/api/auth/register",
            new { username = $"u{Guid.NewGuid():N}"[..20], email, password = "Passwort123!" });
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.Users.SingleAsync(u => u.Email == email);
        user.EmailConfirmed = false;
        user.EmailConfirmationExpiresUtc = null;
        await db.SaveChangesAsync();
        return (user.Id, email);
    }

    [Fact]
    public async Task Benutzerliste_ZeigtBestaetigtStatusOhneEmail()
    {
        var (id, _) = await UnconfirmedUserAsync();
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");

        var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/users");
        var row = list.EnumerateArray().Single(u => u.GetProperty("id").GetInt32() == id);

        Assert.False(row.GetProperty("emailConfirmed").GetBoolean());
        Assert.False(row.TryGetProperty("email", out _));
    }

    [Fact]
    public async Task MailErneutSenden_VerschicktUndSperrt2Minuten()
    {
        var (id, email) = await UnconfirmedUserAsync();
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");

        var first = await admin.PostAsync($"/api/admin/users/{id}/resend-confirmation", null);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        lock (_factory.Mails.Sent) Assert.Contains(_factory.Mails.Sent, m => m.To == email);

        var second = await admin.PostAsync($"/api/admin/users/{id}/resend-confirmation", null);
        Assert.Equal(HttpStatusCode.TooManyRequests, second.StatusCode);
    }

    [Fact]
    public async Task BestaetigtesKonto_Gibt409()
    {
        var admin = await LoginAsync("admin@climbconnect.at", "Admin1234!");
        var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/users");
        var confirmed = list.EnumerateArray().First(u => u.GetProperty("emailConfirmed").GetBoolean());

        var r = await admin.PostAsync($"/api/admin/users/{confirmed.GetProperty("id").GetInt32()}/resend-confirmation", null);

        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
    }

    [Fact]
    public async Task NormalerUser_Bekommt403()
    {
        var (id, _) = await UnconfirmedUserAsync();
        var user = await LoginAsync("user@climbconnect.at", "User1234!");

        var r = await user.PostAsync($"/api/admin/users/{id}/resend-confirmation", null);

        Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode);
    }
}
