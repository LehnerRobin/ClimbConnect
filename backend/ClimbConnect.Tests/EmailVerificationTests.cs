using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using ClimbConnect.API.Data;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Factory mit eingeschalteter E-Mail-Bestätigung (#243).</summary>
public class VerificationFactory : ClimbConnectFactory
{
    protected override bool EmailVerificationRequired => true;
}

/// <summary>E-Mail-Adresse bei der Registrierung bestätigen (#243).</summary>
public class EmailVerificationTests : IClassFixture<VerificationFactory>
{
    private readonly VerificationFactory _factory;
    private readonly HttpClient _client;

    public EmailVerificationTests(VerificationFactory factory)
    {
        _factory = factory;
        _client  = factory.CreateClient();
    }

    private static string NewEmail() => $"neu_{Guid.NewGuid():N}@example.at";

    private Task<HttpResponseMessage> RegisterAsync(string email) =>
        _client.PostAsJsonAsync("/api/auth/register",
            new { username = $"u{Guid.NewGuid():N}"[..20], email, password = "Sicher1234!" });

    private Task<HttpResponseMessage> LoginAsync(string email) =>
        _client.PostAsJsonAsync("/api/auth/login", new { email, password = "Sicher1234!" });

    /// <summary>Token aus dem Link der zuletzt an diese Adresse geschickten Mail.</summary>
    private string TokenFromMail(string email)
    {
        string text;
        lock (_factory.Mails.Sent) text = _factory.Mails.Sent.Last(m => m.To == email).Text;
        var match = Regex.Match(text, @"https://climbconnect\.test/confirm-email\?token=([A-Za-z0-9_\-%]+)");
        Assert.True(match.Success, "Bestätigungs-Link fehlt in der Mail");
        return Uri.UnescapeDataString(match.Groups[1].Value);
    }

    [Fact]
    public async Task Registrierung_SchicktMail_LoginErstNachBestätigung()
    {
        var email = NewEmail();
        var register = await RegisterAsync(email);
        Assert.Equal(HttpStatusCode.OK, register.StatusCode);
        var body = await register.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.GetProperty("confirmationRequired").GetBoolean());
        Assert.False(body.TryGetProperty("token", out _));

        // Vor der Bestätigung: Login gesperrt
        var blocked = await LoginAsync(email);
        Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);
        Assert.Equal("email_not_confirmed",
            (await blocked.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());

        // Link klicken → angemeldet
        var confirm = await _client.PostAsJsonAsync("/api/auth/confirm-email", new { token = TokenFromMail(email) });
        Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
        Assert.False(string.IsNullOrEmpty((await confirm.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()));

        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(email)).StatusCode);
    }

    [Fact]
    public async Task Link_GiltNurEinmal()
    {
        var email = NewEmail();
        await RegisterAsync(email);
        var token = TokenFromMail(email);

        Assert.Equal(HttpStatusCode.OK, (await _client.PostAsJsonAsync("/api/auth/confirm-email", new { token })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.PostAsJsonAsync("/api/auth/confirm-email", new { token })).StatusCode);
    }

    [Fact]
    public async Task AbgelaufenerLink_WirdAbgelehnt_NeuerLinkFunktioniert()
    {
        var email = NewEmail();
        await RegisterAsync(email);
        var oldToken = TokenFromMail(email);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = await db.Users.SingleAsync(u => u.Email == email);
            user.EmailConfirmationExpiresUtc = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        }

        var expired = await _client.PostAsJsonAsync("/api/auth/confirm-email", new { token = oldToken });
        Assert.Equal(HttpStatusCode.BadRequest, expired.StatusCode);
        Assert.Equal("expired", (await expired.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());

        Assert.Equal(HttpStatusCode.OK,
            (await _client.PostAsJsonAsync("/api/auth/resend-confirmation", new { email })).StatusCode);
        var newToken = TokenFromMail(email);
        Assert.NotEqual(oldToken, newToken);
        Assert.Equal(HttpStatusCode.OK, (await _client.PostAsJsonAsync("/api/auth/confirm-email", new { token = newToken })).StatusCode);
    }

    [Fact]
    public async Task ErneutSenden_VerrätNichtObEsDasKontoGibt()
    {
        int before;
        lock (_factory.Mails.Sent) before = _factory.Mails.Sent.Count;

        var unknown = await _client.PostAsJsonAsync("/api/auth/resend-confirmation", new { email = NewEmail() });
        var confirmed = await _client.PostAsJsonAsync("/api/auth/resend-confirmation", new { email = "user@climbconnect.at" });

        Assert.Equal(HttpStatusCode.OK, unknown.StatusCode);
        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
        Assert.Equal(await unknown.Content.ReadAsStringAsync(), await confirmed.Content.ReadAsStringAsync());
        // Weder für die unbekannte noch für die schon bestätigte Adresse wurde eine Mail verschickt
        lock (_factory.Mails.Sent) Assert.Equal(before, _factory.Mails.Sent.Count);
    }

    [Fact]
    public async Task DomainOhneMailServer_WirdAbgelehnt()
    {
        var response = await RegisterAsync($"x{Guid.NewGuid():N}@gmial.com");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("email", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("field").GetString());
    }

    [Fact]
    public async Task BestehendeKonten_KönnenSichWeiterAnmelden()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login",
            new { email = "user@climbconnect.at", password = "User1234!" });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Versandfehler_BrichtRegistrierungNichtAb()
    {
        _factory.Mails.Fail = true;
        try
        {
            var response = await RegisterAsync(NewEmail());
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.False((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("emailSent").GetBoolean());
        }
        finally { _factory.Mails.Fail = false; }
    }

    [Fact]
    public void Token_WirdNurAlsHashGespeichert()
    {
        var user = new ClimbConnect.API.Models.User();
        var token = EmailVerification.NewToken(user, DateTime.UtcNow);
        Assert.NotEqual(token, user.EmailConfirmationTokenHash);
        Assert.Equal(EmailVerification.Hash(token), user.EmailConfirmationTokenHash);
        Assert.True(token.Length >= 40);
    }

    [Fact]
    public void Dns_AntwortKopfWirdRichtigGelesen()
    {
        // Kopf: Fehlercode 3 (Domain gibt es nicht) bzw. eine Antwort
        var noDomain = new byte[12]; noDomain[3] = 0x83;
        var found    = new byte[12]; found[7] = 1;
        Assert.Equal(DnsEmailDomainChecker.DnsResult.NoDomain, DnsEmailDomainChecker.ParseAnswer(noDomain));
        Assert.Equal(DnsEmailDomainChecker.DnsResult.Found, DnsEmailDomainChecker.ParseAnswer(found));
        Assert.Equal(DnsEmailDomainChecker.DnsResult.Empty, DnsEmailDomainChecker.ParseAnswer(new byte[12]));

        var query = DnsEmailDomainChecker.BuildQuery("gmx.at", 15, 0x1234);
        // Id, Flags, 1 Frage, Name als Labels "3gmx2at0", Typ 15, Klasse 1
        Assert.Equal(new byte[] { 0x12, 0x34, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0,
                                  3, (byte)'g', (byte)'m', (byte)'x', 2, (byte)'a', (byte)'t', 0, 0, 15, 0, 1 }, query);
    }
}
