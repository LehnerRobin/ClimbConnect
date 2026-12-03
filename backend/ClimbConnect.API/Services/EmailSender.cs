using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace ClimbConnect.API.Services;

/// <summary>Verschickt E-Mails (#243). Austauschbar, damit Tests und lokale Entwicklung ohne Versanddienst laufen.</summary>
public interface IEmailSender
{
    /// <summary>Schickt eine E-Mail mit HTML- und Text-Inhalt.</summary>
    Task SendAsync(string toEmail, string toName, string subject, string html, string text, CancellationToken ct = default);
}

/// <summary>
/// Versand über die HTTP-Schnittstelle von Brevo (kostenlos bis 300 Mails/Tag).
/// Konfiguration: <c>Brevo:ApiKey</c>, <c>Mail:FromAddress</c> (in Brevo bestätigter Absender), <c>Mail:FromName</c>.
/// </summary>
public class BrevoEmailSender(HttpClient http, IConfiguration config) : IEmailSender
{
    /// <summary>Endpunkt der Brevo-API für einzelne Mails.</summary>
    public const string Endpoint = "https://api.brevo.com/v3/smtp/email";

    /// <inheritdoc />
    public async Task SendAsync(string toEmail, string toName, string subject, string html, string text, CancellationToken ct = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint);
        request.Headers.Add("api-key", config["Brevo:ApiKey"]);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Content = JsonContent.Create(new
        {
            sender      = new { email = config["Mail:FromAddress"], name = config["Mail:FromName"] ?? "ClimbConnect" },
            to          = new[] { new { email = toEmail, name = toName } },
            subject,
            htmlContent = html,
            textContent = text
        });

        using var response = await http.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(ct);
            throw new InvalidOperationException($"Brevo hat die E-Mail abgelehnt ({(int)response.StatusCode}): {body}");
        }
    }
}

/// <summary>
/// Ersatz ohne Versanddienst (lokale Entwicklung): schreibt die E-Mail ins Log,
/// damit man den Bestätigungs-Link trotzdem anklicken kann.
/// </summary>
public class LogEmailSender(ILogger<LogEmailSender> logger) : IEmailSender
{
    /// <inheritdoc />
    public Task SendAsync(string toEmail, string toName, string subject, string html, string text, CancellationToken ct = default)
    {
        logger.LogWarning("Kein Brevo:ApiKey gesetzt – E-Mail nicht verschickt. An {To}: {Subject}\n{Text}", toEmail, subject, text);
        return Task.CompletedTask;
    }
}
