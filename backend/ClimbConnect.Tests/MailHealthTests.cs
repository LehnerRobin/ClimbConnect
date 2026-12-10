using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;

namespace ClimbConnect.Tests;

/// <summary>Uhr, die man in Tests vorstellen kann.</summary>
public class TestClock(DateTimeOffset start) : TimeProvider
{
    /// <summary>Aktuelle Testzeit.</summary>
    public DateTimeOffset Now { get; set; } = start;

    /// <inheritdoc />
    public override DateTimeOffset GetUtcNow() => Now;
}

/// <summary>Schlüsselprüfung mit festem Ergebnis; zählt, wie oft gefragt wurde.</summary>
public class FakeKeyProbe(KeyProbeResult result) : IMailKeyProbe
{
    /// <summary>Ergebnis der nächsten Prüfungen.</summary>
    public KeyProbeResult Result { get; set; } = result;

    /// <summary>Anzahl der Anfragen an den „Mail-Dienst“.</summary>
    public int Calls { get; private set; }

    /// <inheritdoc />
    public Task<KeyProbeResult> CheckAsync(CancellationToken ct = default)
    {
        Calls++;
        return Task.FromResult(Result);
    }
}

/// <summary>Versand, der auf Wunsch fehlschlägt.</summary>
public class FlakySender : IEmailSender
{
    /// <summary>Wenn true, wirft der nächste Versand eine Ausnahme.</summary>
    public bool Fail { get; set; }

    /// <inheritdoc />
    public Task SendAsync(string toEmail, string toName, string subject, string html, string text, CancellationToken ct = default) =>
        Fail ? throw new InvalidOperationException("Brevo hat die E-Mail abgelehnt (400): geheimer Text an a@b.at")
             : Task.CompletedTask;
}

/// <summary>Auffangnetz Mailversand (#425): Status, Grund-Codes, Cache und 80-Tage-Warnung.</summary>
public class MailHealthTests : IDisposable
{
    private readonly string _file = Path.Combine(Path.GetTempPath(), $"mail-status-test-{Guid.NewGuid():N}.json");
    private readonly TestClock _clock = new(new DateTimeOffset(2026, 12, 10, 12, 0, 0, TimeSpan.Zero));

    public void Dispose()
    {
        if (File.Exists(_file)) File.Delete(_file);
    }

    private MailHealthService Create(string? apiKey, IMailKeyProbe? probe)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Brevo:ApiKey"]         = apiKey,
            ["MailHealth:StateFile"] = _file
        }).Build();
        return new MailHealthService(config, _clock, NullLogger<MailHealthService>.Instance, probe);
    }

    [Fact]
    public async Task OhneSchluessel_Gestoert()
    {
        var s = await Create(null, null).GetStatusAsync();
        Assert.Equal(MailHealth.Gestoert, s.Status);
        Assert.Equal(MailHealth.KeinSchluessel, s.Grund);
    }

    [Fact]
    public async Task SchluesselGueltig_Ok()
    {
        var s = await Create("key", new FakeKeyProbe(KeyProbeResult.Ok)).GetStatusAsync();
        Assert.Equal(MailHealth.Ok, s.Status);
        Assert.Null(s.Grund);
    }

    [Fact]
    public async Task SchluesselAbgelehnt_Gestoert()
    {
        var s = await Create("key", new FakeKeyProbe(KeyProbeResult.Rejected)).GetStatusAsync();
        Assert.Equal(MailHealth.Gestoert, s.Status);
        Assert.Equal(MailHealth.SchluesselAbgelehnt, s.Grund);
    }

    [Fact]
    public async Task BrevoNichtErreichbar_Gestoert()
    {
        var s = await Create("key", new FakeKeyProbe(KeyProbeResult.Unreachable)).GetStatusAsync();
        Assert.Equal(MailHealth.BrevoNichtErreichbar, s.Grund);
    }

    [Fact]
    public async Task LetzterVersandFehlgeschlagen_Gestoert_BisWiederEinVersandKlappt()
    {
        var health = Create("key", new FakeKeyProbe(KeyProbeResult.Ok));
        var sender = new FlakySender { Fail = true };
        var monitored = new MonitoredEmailSender(sender, health);

        await Assert.ThrowsAsync<InvalidOperationException>(() => monitored.SendAsync("a@b.at", "A", "S", "h", "t"));
        Assert.Equal(MailHealth.VersandFehlgeschlagen, (await health.GetStatusAsync()).Grund);

        _clock.Now = _clock.Now.AddMinutes(5);
        sender.Fail = false;
        await monitored.SendAsync("a@b.at", "A", "S", "h", "t");
        Assert.Equal(MailHealth.Ok, (await health.GetStatusAsync()).Status);
    }

    [Fact]
    public async Task SchluesselprüfungHoechstensEinmalProStunde()
    {
        var probe = new FakeKeyProbe(KeyProbeResult.Ok);
        var health = Create("key", probe);

        for (var i = 0; i < 5; i++) await health.GetStatusAsync();
        Assert.Equal(1, probe.Calls);

        _clock.Now = _clock.Now.AddMinutes(61);
        await health.GetStatusAsync();
        Assert.Equal(2, probe.Calls);
    }

    [Fact]
    public async Task AchtzigTageOhneVersand_Warnung()
    {
        var health = Create("key", new FakeKeyProbe(KeyProbeResult.Ok));
        await new MonitoredEmailSender(new FlakySender(), health).SendAsync("a@b.at", "A", "S", "h", "t");

        _clock.Now = _clock.Now.AddDays(79);
        Assert.Equal(MailHealth.Ok, (await health.GetStatusAsync()).Status);

        _clock.Now = _clock.Now.AddDays(1);
        var s = await health.GetStatusAsync();
        Assert.Equal(MailHealth.Warnung, s.Status);
        Assert.Equal(MailHealth.SchluesselLaeuftBaldAb, s.Grund);
    }

    [Fact]
    public async Task OhneBisherigenVersand_ZaehltAbErstemStart()
    {
        Create("key", new FakeKeyProbe(KeyProbeResult.Ok));
        _clock.Now = _clock.Now.AddDays(80);
        // Neuer Dienst (= Neustart) liest den gespeicherten Startzeitpunkt
        var s = await Create("key", new FakeKeyProbe(KeyProbeResult.Ok)).GetStatusAsync();
        Assert.Equal(MailHealth.Warnung, s.Status);
    }

    [Fact]
    public async Task LetzterVersandUeberlebtNeustart()
    {
        var first = Create("key", new FakeKeyProbe(KeyProbeResult.Ok));
        _clock.Now = _clock.Now.AddDays(70);
        await new MonitoredEmailSender(new FlakySender(), first).SendAsync("a@b.at", "A", "S", "h", "t");

        _clock.Now = _clock.Now.AddDays(20); // 90 Tage nach Start, aber nur 20 nach dem Versand
        var s = await Create("key", new FakeKeyProbe(KeyProbeResult.Ok)).GetStatusAsync();
        Assert.Equal(MailHealth.Ok, s.Status);
    }

    [Fact]
    public async Task StatusdateiEnthaeltKeineAdressen()
    {
        var health = Create("key", new FakeKeyProbe(KeyProbeResult.Ok));
        var monitored = new MonitoredEmailSender(new FlakySender { Fail = true }, health);
        await Assert.ThrowsAsync<InvalidOperationException>(() => monitored.SendAsync("geheim@example.at", "A", "S", "h", "t"));

        var content = await File.ReadAllTextAsync(_file);
        Assert.DoesNotContain("geheim", content);
        Assert.DoesNotContain("@", content);
    }
}

/// <summary>Endpunkt <c>GET /api/health/mail</c> (#425) – in Tests ist kein Brevo-Schlüssel gesetzt.</summary>
public class MailHealthEndpointTests(ClimbConnectFactory factory) : IClassFixture<ClimbConnectFactory>
{
    [Fact]
    public async Task OhneSchluessel_503_NurStatusGrundZeitpunkt()
    {
        var response = await factory.CreateClient().GetAsync("/api/health/mail");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("gestört", body.GetProperty("status").GetString());
        Assert.Equal("kein_schluessel", body.GetProperty("grund").GetString());
        Assert.True(body.TryGetProperty("geprueftUm", out _));
        Assert.Equal(3, body.EnumerateObject().Count());
    }

    [Fact]
    public async Task OhneLoginErreichbar()
    {
        var response = await factory.CreateClient().GetAsync("/api/health/mail");
        Assert.NotEqual(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
