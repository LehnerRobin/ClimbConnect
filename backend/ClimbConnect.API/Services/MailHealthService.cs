using System.Net;
using System.Text.Json;

namespace ClimbConnect.API.Services;

/// <summary>
/// Ergebnis der Prüfung des Mailversands (#425). Enthält absichtlich nur einen Grund-Code und den
/// Zeitpunkt – keine Adressen, keinen Schlüssel und keine Fehlertexte von Brevo, weil der Status öffentlich ist.
/// </summary>
/// <param name="Status"><c>ok</c>, <c>warnung</c> oder <c>gestört</c>.</param>
/// <param name="Grund">Grund-Code bei <c>warnung</c>/<c>gestört</c>, sonst <c>null</c>.</param>
/// <param name="GeprueftUm">Zeitpunkt der Auswertung (UTC).</param>
public record MailHealthStatus(string Status, string? Grund, DateTimeOffset GeprueftUm);

/// <summary>Mögliche Werte für Status und Grund (gleiche Schreibweise wie in der OpenSpec).</summary>
public static class MailHealth
{
    public const string Ok       = "ok";
    public const string Warnung  = "warnung";
    public const string Gestoert = "gestört";

    public const string KeinSchluessel          = "kein_schluessel";
    public const string SchluesselAbgelehnt     = "schluessel_abgelehnt";
    public const string BrevoNichtErreichbar    = "brevo_nicht_erreichbar";
    public const string VersandFehlgeschlagen   = "versand_fehlgeschlagen";
    public const string SchluesselLaeuftBaldAb  = "schluessel_laeuft_bald_ab";
}

/// <summary>Ergebnis der Schlüsselprüfung beim Mail-Dienst.</summary>
public enum KeyProbeResult { Ok, Rejected, Unreachable }

/// <summary>Prüft den Schlüssel des Mail-Dienstes, ohne eine E-Mail zu verschicken (austauschbar für Tests).</summary>
public interface IMailKeyProbe
{
    /// <summary>Fragt beim Mail-Dienst an, ob der Schlüssel gültig ist.</summary>
    Task<KeyProbeResult> CheckAsync(CancellationToken ct = default);
}

/// <summary>
/// Prüft den Brevo-Schlüssel über eine lesende Statistik-Abfrage. Die ist mit unserem eingeschränkten
/// Schlüssel („Transaktions-E-Mails“) erlaubt und verschickt nichts.
/// </summary>
public class BrevoKeyProbe(HttpClient http, IConfiguration config) : IMailKeyProbe
{
    /// <summary>Lesender Endpunkt, der nur einen gültigen Schlüssel braucht.</summary>
    public const string Endpoint = "https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1";

    /// <inheritdoc />
    public async Task<KeyProbeResult> CheckAsync(CancellationToken ct = default)
    {
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, Endpoint);
            request.Headers.Add("api-key", config["Brevo:ApiKey"]);
            request.Headers.Add("accept", "application/json");
            using var response = await http.SendAsync(request, ct);

            if (response.IsSuccessStatusCode) return KeyProbeResult.Ok;
            // 401 = Schlüssel ungültig/abgelaufen, 403 = Schlüssel hat die Berechtigung verloren
            return response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
                ? KeyProbeResult.Rejected
                : KeyProbeResult.Unreachable;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            return KeyProbeResult.Unreachable;
        }
    }
}

/// <summary>
/// Merkt sich, ob der Mailversand funktioniert, und wertet daraus den öffentlichen Status aus (#425).
/// Singleton: Versandergebnisse kommen von <see cref="MonitoredEmailSender"/>, abgefragt wird über
/// <c>GET /api/health/mail</c>.
/// </summary>
public class MailHealthService
{
    /// <summary>Nach so vielen Tagen ohne erfolgreichen Versand wird gewarnt (Brevo schaltet nach 90 Tagen ab).</summary>
    public static readonly TimeSpan WarnungNachInaktivitaet = TimeSpan.FromDays(80);

    /// <summary>So lange gilt eine Schlüsselprüfung, bevor Brevo wieder gefragt wird.</summary>
    public static readonly TimeSpan PruefungGueltig = TimeSpan.FromHours(1);

    private readonly bool _keyConfigured;
    private readonly IMailKeyProbe? _probe;
    private readonly TimeProvider _time;
    private readonly string _stateFile;
    private readonly ILogger<MailHealthService> _logger;
    private readonly SemaphoreSlim _probeLock = new(1, 1);
    private readonly object _stateLock = new();

    private State _state;
    private (KeyProbeResult Result, DateTimeOffset At)? _lastProbe;

    /// <summary>Gespeicherter Zustand in <c>Data/mail-status.json</c> – überlebt Neustarts und Updates.</summary>
    private sealed record State(DateTimeOffset TrackingSince, DateTimeOffset? LastSuccess, DateTimeOffset? LastFailure);

    /// <summary>Erstellt den Dienst. Ohne Schlüssel gibt es auch keine Prüfung (<paramref name="probe"/> = null).</summary>
    public MailHealthService(IConfiguration config, TimeProvider time, ILogger<MailHealthService> logger, IMailKeyProbe? probe = null)
    {
        _keyConfigured = !string.IsNullOrWhiteSpace(config["Brevo:ApiKey"]);
        _probe     = probe;
        _time      = time;
        _logger    = logger;
        _stateFile = config["MailHealth:StateFile"]
                     ?? Path.Combine(AppContext.BaseDirectory, "Data", "mail-status.json");
        _state     = Load() ?? new State(time.GetUtcNow(), null, null);
        Save();
    }

    /// <summary>Wird nach jedem Versandversuch aufgerufen. Speichert nur Zeitpunkte, keine Empfänger.</summary>
    public void RecordSend(bool success)
    {
        var now = _time.GetUtcNow();
        lock (_stateLock)
            _state = success ? _state with { LastSuccess = now } : _state with { LastFailure = now };
        Save();
    }

    /// <summary>Wertet den aktuellen Zustand aus. Fragt Brevo höchstens einmal pro Stunde.</summary>
    public async Task<MailHealthStatus> GetStatusAsync(CancellationToken ct = default)
    {
        var now = _time.GetUtcNow();
        if (!_keyConfigured || _probe is null)
            return new(MailHealth.Gestoert, MailHealth.KeinSchluessel, now);

        var probe = await ProbeCachedAsync(now, ct);
        if (probe == KeyProbeResult.Rejected)
            return new(MailHealth.Gestoert, MailHealth.SchluesselAbgelehnt, now);
        if (probe == KeyProbeResult.Unreachable)
            return new(MailHealth.Gestoert, MailHealth.BrevoNichtErreichbar, now);

        State state;
        lock (_stateLock) state = _state;

        // Letzter Versuch gescheitert und seitdem nichts geklappt
        if (state.LastFailure is { } failed && (state.LastSuccess is null || state.LastSuccess < failed))
            return new(MailHealth.Gestoert, MailHealth.VersandFehlgeschlagen, now);

        // Brevo schaltet ungenutzte Schlüssel nach 90 Tagen ab – nach 80 Tagen vorwarnen
        var lastUse = state.LastSuccess ?? state.TrackingSince;
        if (now - lastUse >= WarnungNachInaktivitaet)
            return new(MailHealth.Warnung, MailHealth.SchluesselLaeuftBaldAb, now);

        return new(MailHealth.Ok, null, now);
    }

    /// <summary>Schlüsselprüfung mit Zwischenspeicher; parallele Aufrufe warten auf eine gemeinsame Prüfung.</summary>
    private async Task<KeyProbeResult> ProbeCachedAsync(DateTimeOffset now, CancellationToken ct)
    {
        if (_lastProbe is { } cached && now - cached.At < PruefungGueltig) return cached.Result;

        await _probeLock.WaitAsync(ct);
        try
        {
            if (_lastProbe is { } again && now - again.At < PruefungGueltig) return again.Result;
            var result = await _probe!.CheckAsync(ct);
            _lastProbe = (result, now);
            return result;
        }
        finally
        {
            _probeLock.Release();
        }
    }

    /// <summary>Liest den gespeicherten Zustand; eine kaputte oder fehlende Datei zählt als „neu“.</summary>
    private State? Load()
    {
        try
        {
            return File.Exists(_stateFile) ? JsonSerializer.Deserialize<State>(File.ReadAllText(_stateFile)) : null;
        }
        catch (Exception ex) when (ex is IOException or JsonException or UnauthorizedAccessException)
        {
            _logger.LogWarning(ex, "Mail-Status konnte nicht gelesen werden – starte neu.");
            return null;
        }
    }

    /// <summary>Schreibt den Zustand. Ein Fehler hier darf den Mailversand nie stören.</summary>
    private void Save()
    {
        try
        {
            State snapshot;
            lock (_stateLock) snapshot = _state;
            Directory.CreateDirectory(Path.GetDirectoryName(_stateFile)!);
            File.WriteAllText(_stateFile, JsonSerializer.Serialize(snapshot));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            _logger.LogWarning(ex, "Mail-Status konnte nicht gespeichert werden.");
        }
    }
}

/// <summary>
/// Hülle um den echten Versand: meldet jedes Ergebnis an <see cref="MailHealthService"/> und gibt
/// Fehler unverändert weiter (die Aufrufer fangen sie wie bisher ab).
/// </summary>
public class MonitoredEmailSender(IEmailSender inner, MailHealthService health) : IEmailSender
{
    /// <inheritdoc />
    public async Task SendAsync(string toEmail, string toName, string subject, string html, string text, CancellationToken ct = default)
    {
        try
        {
            await inner.SendAsync(toEmail, toName, subject, html, text, ct);
            health.RecordSend(success: true);
        }
        catch
        {
            health.RecordSend(success: false);
            throw;
        }
    }
}
