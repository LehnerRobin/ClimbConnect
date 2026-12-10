using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ClimbConnect.API.Data;
using ClimbConnect.API.Services;

namespace ClimbConnect.Tests;

/// <summary>
/// WebApplicationFactory für Integrationstests — ersetzt SQLite durch eine
/// In-Memory-Datenbank, damit kein echtes Dateisystem benötigt wird.
/// Jede Factory-Instanz (= 1 pro Testklasse) bekommt eine eigene Datenbank.
/// </summary>
public class ClimbConnectFactory : WebApplicationFactory<Program>
{
    // Einmal pro Instanz evaluiert → stabiler DB-Name für alle Tests in der Klasse
    private readonly string _dbName = $"TestDb_{Guid.NewGuid()}";

    /// <summary>
    /// Erlaubte Login-/Registrierungsversuche pro Minute. Alle Tests laufen von derselben
    /// "IP", deshalb standardmäßig hoch – RateLimitTests setzt einen kleinen Wert.
    /// </summary>
    protected virtual int AuthPermitLimit => 10_000;

    /// <summary>
    /// E-Mail-Bestätigung (#243). In den meisten Tests aus, damit Registrieren direkt einloggt;
    /// EmailVerificationTests schaltet sie ein.
    /// </summary>
    protected virtual bool EmailVerificationRequired => false;

    /// <summary>Hier landen in Tests alle "verschickten" E-Mails.</summary>
    public FakeEmailSender Mails { get; } = new();

    /// <summary>Domains, die laut Test-DNS keine Mails empfangen können.</summary>
    public HashSet<string> DeadDomains { get; } = new(StringComparer.OrdinalIgnoreCase) { "gmial.com" };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("RateLimit:AuthPermitLimit", AuthPermitLimit.ToString());
        // Über die App-Konfiguration statt UseSetting – diese Werte werden erst zur Laufzeit gelesen
        builder.ConfigureAppConfiguration(config => config.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["EmailVerification:Required"] = EmailVerificationRequired.ToString(),
            ["App:PublicUrl"]              = "https://climbconnect.test",
            // Eigene Mail-Status-Datei pro Factory, damit Tests nichts im bin-Ordner teilen (#425)
            ["MailHealth:StateFile"]       = Path.Combine(Path.GetTempPath(), $"mail-status-{_dbName}.json")
        }));

        builder.ConfigureServices(services =>
        {
            // Alle DbContext-Options-Registrierungen entfernen
            var toRemove = services
                .Where(d => d.ServiceType == typeof(DbContextOptions<AppDbContext>))
                .ToList();
            foreach (var d in toRemove) services.Remove(d);

            // Kein automatisches Löschen vergangener Termine während der Tests (#242) –
            // die Tests rufen AppointmentArchiveService.ArchiveEndedAsync gezielt selbst auf
            var archiver = services.Where(d => d.ImplementationType == typeof(AppointmentArchiveService)).ToList();
            foreach (var d in archiver) services.Remove(d);

            // Kein echter Mailversand und keine echten DNS-Abfragen in Tests (#243)
            foreach (var d in services.Where(d => d.ServiceType == typeof(IEmailSender) || d.ServiceType == typeof(IEmailDomainChecker)).ToList())
                services.Remove(d);
            services.AddSingleton<IEmailSender>(Mails);
            services.AddSingleton<IEmailDomainChecker>(new FakeDomainChecker(DeadDomains));

            // In-Memory-Datenbank mit fixem Namen für diese Factory-Instanz
            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_dbName));
        });

        builder.UseEnvironment("Testing");
    }
}

/// <summary>Merkt sich E-Mails statt sie zu verschicken.</summary>
public class FakeEmailSender : IEmailSender
{
    /// <summary>Verschickte Mails: Empfänger und Text.</summary>
    public List<(string To, string Text)> Sent { get; } = [];

    /// <summary>Simuliert einen Ausfall des Versanddienstes.</summary>
    public bool Fail { get; set; }

    public Task SendAsync(string toEmail, string toName, string subject, string html, string text, CancellationToken ct = default)
    {
        if (Fail) throw new InvalidOperationException("Versand fehlgeschlagen (Test)");
        lock (Sent) Sent.Add((toEmail, text));
        return Task.CompletedTask;
    }
}

/// <summary>DNS-Ersatz: alles empfängt Mails außer den angegebenen Domains.</summary>
public class FakeDomainChecker(HashSet<string> deadDomains) : IEmailDomainChecker
{
    public Task<bool> CanReceiveMailAsync(string domain, CancellationToken ct = default) =>
        Task.FromResult(!deadDomains.Contains(domain));
}
