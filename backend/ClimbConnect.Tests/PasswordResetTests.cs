using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace ClimbConnect.Tests;

/// <summary>„Passwort vergessen“ (#435) – alle Szenarien aus der OpenSpec passwort-vergessen.</summary>
public class PasswordResetTests : IClassFixture<ClimbConnectFactory>
{
    private const string OldPassword = "AltesPasswort1!";
    private const string NewPassword = "NeuesPasswort2!";
    private const string NeutralAnswer = "Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs.";

    private readonly ClimbConnectFactory _factory;
    private readonly HttpClient _client;

    public PasswordResetTests(ClimbConnectFactory factory)
    {
        _factory = factory;
        _client  = factory.CreateClient();
    }

    // ---------- Hilfsmethoden ----------

    /// <summary>Registriert ein frisches Konto (Bestätigung ist in dieser Factory aus) und gibt die Adresse zurück.</summary>
    private async Task<string> RegisterAsync()
    {
        var email = $"pw_{Guid.NewGuid():N}@example.at";
        var r = await _client.PostAsJsonAsync("/api/auth/register",
            new { username = $"p{Guid.NewGuid():N}"[..20], email, password = OldPassword });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        return email;
    }

    private Task<HttpResponseMessage> ForgotAsync(string email) =>
        _client.PostAsJsonAsync("/api/auth/forgot-password", new { email });

    private Task<HttpResponseMessage> ResetAsync(string token, string password = NewPassword) =>
        _client.PostAsJsonAsync("/api/auth/reset-password", new { token, newPassword = password });

    private Task<HttpResponseMessage> LoginAsync(string email, string password) =>
        _client.PostAsJsonAsync("/api/auth/login", new { email, password });

    private int MailCount(string email)
    {
        lock (_factory.Mails.Sent) return _factory.Mails.Sent.Count(m => m.To == email);
    }

    /// <summary>Token aus der zuletzt an diese Adresse geschickten Rücksetz-Mail.</summary>
    private string TokenFromMail(string email)
    {
        string text;
        lock (_factory.Mails.Sent) text = _factory.Mails.Sent.Last(m => m.To == email).Text;
        var match = Regex.Match(text, @"https://climbconnect\.test/passwort-neu\?token=([A-Za-z0-9_\-%]+)");
        Assert.True(match.Success, "Rücksetz-Link fehlt in der Mail");
        return Uri.UnescapeDataString(match.Groups[1].Value);
    }

    private async Task<string> TokenFrom(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!;

    private async Task WithDbAsync(Func<AppDbContext, Task> action)
    {
        using var scope = _factory.Services.CreateScope();
        await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    // ---------- Antrag ----------

    [Fact]
    public async Task RegistriertesKonto_BekommtMail_AnGespeicherteAdresse()
    {
        var email = await RegisterAsync();

        // Andere Schreibweise beim Eingeben – verschickt wird an die im Konto gespeicherte Adresse
        var r = await ForgotAsync("  " + email.ToUpperInvariant() + " ");

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal(NeutralAnswer, (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("message").GetString());
        Assert.Equal(1, MailCount(email));
        Assert.Equal(0, MailCount(email.ToUpperInvariant()));
    }

    [Fact]
    public async Task UnbekannteAdresse_KeineMail_GleicheAntwort()
    {
        var unknown = $"niemand_{Guid.NewGuid():N}@example.at";

        var r = await ForgotAsync(unknown);

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal(NeutralAnswer, (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("message").GetString());
        Assert.Equal(0, MailCount(unknown));
    }

    [Fact]
    public async Task ZweiAntraegeKurzHintereinander_NurEineMail()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);
        var second = await ForgotAsync(email);

        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        Assert.Equal(1, MailCount(email));
    }

    [Fact]
    public async Task NachZweiMinuten_NeuerLink_AlterUngueltig()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);
        var oldToken = TokenFromMail(email);

        // Den ersten Antrag 3 Minuten in die Vergangenheit schieben
        await WithDbAsync(async db =>
        {
            var u = await db.Users.SingleAsync(x => x.Email == email);
            u.PasswordResetExpiresUtc = u.PasswordResetExpiresUtc!.Value.AddMinutes(-3);
            await db.SaveChangesAsync();
        });
        await ForgotAsync(email);
        Assert.Equal(2, MailCount(email));

        Assert.Equal(HttpStatusCode.BadRequest, (await ResetAsync(oldToken)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await ResetAsync(TokenFromMail(email))).StatusCode);
    }

    // ---------- Neues Passwort ----------

    [Fact]
    public async Task NeuesPasswort_GiltSofort_AltesNicht_DirektAngemeldet()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);

        var reset = await ResetAsync(TokenFromMail(email));
        Assert.Equal(HttpStatusCode.OK, reset.StatusCode);

        // Mit dem zurückgegebenen Token ist man angemeldet
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/users/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", await TokenFrom(reset));
        Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(request)).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(email, NewPassword)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync(email, OldPassword)).StatusCode);
    }

    [Fact]
    public async Task LinkNurEinmalVerwendbar()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);
        var token = TokenFromMail(email);

        Assert.Equal(HttpStatusCode.OK, (await ResetAsync(token)).StatusCode);

        var again = await ResetAsync(token, "NochEinPasswort3!");
        Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
        Assert.Equal("invalid", (await again.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(email, NewPassword)).StatusCode);
    }

    [Fact]
    public async Task AbgelaufenerLink_AendertNichts()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);
        var token = TokenFromMail(email);

        await WithDbAsync(async db =>
        {
            var u = await db.Users.SingleAsync(x => x.Email == email);
            u.PasswordResetExpiresUtc = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        });

        var r = await ResetAsync(token);
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("expired", (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(email, OldPassword)).StatusCode);
    }

    [Fact]
    public async Task ZuKurzesPasswort_Abgelehnt()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);

        Assert.Equal(HttpStatusCode.BadRequest, (await ResetAsync(TokenFromMail(email), "kurz")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(email, OldPassword)).StatusCode);
    }

    [Fact]
    public async Task AlteAnmeldungen_NachZuruecksetzenUngueltig()
    {
        var email = await RegisterAsync();
        var oldJwt = await TokenFrom(await LoginAsync(email, OldPassword));

        await ForgotAsync(email);
        await Task.Delay(1100); // iat ist sekundengenau
        Assert.Equal(HttpStatusCode.OK, (await ResetAsync(TokenFromMail(email))).StatusCode);

        var request = new HttpRequestMessage(HttpMethod.Get, "/api/users/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", oldJwt);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.SendAsync(request)).StatusCode);
    }

    [Fact]
    public async Task ZuruecksetzenBestaetigtDieEmail()
    {
        var email = await RegisterAsync();
        await WithDbAsync(async db =>
        {
            (await db.Users.SingleAsync(x => x.Email == email)).EmailConfirmed = false;
            await db.SaveChangesAsync();
        });
        await ForgotAsync(email);
        await ResetAsync(TokenFromMail(email));

        await WithDbAsync(async db =>
            Assert.True((await db.Users.SingleAsync(x => x.Email == email)).EmailConfirmed));
    }

    [Fact]
    public async Task TokenWirdNurAlsHashGespeichert()
    {
        var email = await RegisterAsync();
        await ForgotAsync(email);
        var token = TokenFromMail(email);

        await WithDbAsync(async db =>
        {
            var u = await db.Users.SingleAsync(x => x.Email == email);
            Assert.NotNull(u.PasswordResetTokenHash);
            Assert.NotEqual(token, u.PasswordResetTokenHash);
        });
    }

    // ---------- Notfall-Admin ----------

    [Fact]
    public async Task Seed_LegtKeinenZweitenAdminAn_WennAdresseGeaendert()
    {
        await WithDbAsync(async db =>
        {
            var admin = await db.Users.SingleAsync(u => u.Email == "admin@climbconnect.at");
            admin.Email = $"robin_{Guid.NewGuid():N}@example.at";
            await db.SaveChangesAsync();

            var env = _factory.Services.GetRequiredService<IHostEnvironment>();
            var config = _factory.Services.GetRequiredService<IConfiguration>();
            await SeedData.InitAsync(db, env, config);

            Assert.Equal(1, await db.Users.CountAsync(u => u.Role == "admin"));
            Assert.False(await db.Users.AnyAsync(u => u.Email == "admin@climbconnect.at"));

            // Aufräumen für andere Tests dieser Klasse
            admin.Email = "admin@climbconnect.at";
            await db.SaveChangesAsync();
        });
    }
}
