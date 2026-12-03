using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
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

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("RateLimit:AuthPermitLimit", AuthPermitLimit.ToString());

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

            // In-Memory-Datenbank mit fixem Namen für diese Factory-Instanz
            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_dbName));
        });

        builder.UseEnvironment("Testing");
    }
}
