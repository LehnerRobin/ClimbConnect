using System.Net;
using System.Security.Cryptography;
using System.Text;
using ClimbConnect.API.Models;

namespace ClimbConnect.API.Services;

/// <summary>
/// Bestätigungs-Link für die E-Mail-Adresse (#243): zufälliger Token, in der Datenbank nur als
/// SHA-256-Hash gespeichert – wer die Datenbank sieht, kann damit kein Konto bestätigen.
/// </summary>
public static class EmailVerification
{
    /// <summary>So lange ist ein Link gültig.</summary>
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(24);

    /// <summary>Ist die Bestätigung eingeschaltet? Standard ja; die Tests schalten sie aus.</summary>
    public static bool IsRequired(IConfiguration config) => config.GetValue("EmailVerification:Required", true);

    /// <summary>Mindestabstand zwischen zwei Bestätigungsmails, die ein Admin auslöst (#469).</summary>
    public static readonly TimeSpan ResendDelay = TimeSpan.FromMinutes(2);

    /// <summary>Wurde vor weniger als <see cref="ResendDelay"/> schon ein Link erzeugt? Die Sendezeit ergibt sich aus Ablauf minus Gültigkeit.</summary>
    public static bool RecentlySent(User user, DateTime nowUtc) =>
        user.EmailConfirmationExpiresUtc is { } expires && expires - Lifetime > nowUtc - ResendDelay;

    /// <summary>Erzeugt einen neuen Token, speichert Hash und Ablaufzeit am User und gibt den Token zurück.</summary>
    public static string NewToken(User user, DateTime nowUtc)
    {
        var token = NewRandomToken();
        user.EmailConfirmationTokenHash  = Hash(token);
        user.EmailConfirmationExpiresUtc = nowUtc + Lifetime;
        return token;
    }

    /// <summary>32 Zufallsbytes als URL-tauglicher Text – auch für den Rücksetz-Link (#435).</summary>
    public static string NewRandomToken() => Base64Url(RandomNumberGenerator.GetBytes(32));

    /// <summary>SHA-256 als Hex – so wird der Token gesucht und verglichen.</summary>
    public static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    /// <summary>Basis-URL der App für den Link: <c>App:PublicUrl</c>, sonst die Adresse der Anfrage.</summary>
    public static string PublicUrl(IConfiguration config, HttpRequest request) =>
        (config["App:PublicUrl"] is { Length: > 0 } url ? url : $"{request.Scheme}://{request.Host}").TrimEnd('/');

    /// <summary>Schickt die Bestätigungs-Mail mit Link auf die Frontend-Seite /confirm-email.</summary>
    public static Task SendAsync(IEmailSender sender, User user, string token, string publicUrl, CancellationToken ct = default)
    {
        var link = $"{publicUrl}/confirm-email?token={Uri.EscapeDataString(token)}";
        var name = WebUtility.HtmlEncode(user.Username);
        var html = $"""
            <p>Hallo {name},</p>
            <p>willkommen bei ClimbConnect! Bitte bestätige deine E-Mail-Adresse:</p>
            <p><a href="{link}" style="display:inline-block;padding:10px 18px;background:#A8431B;color:#fff;border-radius:8px;text-decoration:none">E-Mail bestätigen</a></p>
            <p>Der Link gilt 24 Stunden. Falls du dich nicht registriert hast, ignoriere diese E-Mail einfach.</p>
            """;
        var text = $"Hallo {user.Username},\n\nbitte bestätige deine E-Mail-Adresse für ClimbConnect:\n{link}\n\n" +
                   "Der Link gilt 24 Stunden. Falls du dich nicht registriert hast, ignoriere diese E-Mail einfach.";
        return sender.SendAsync(user.Email, user.Username, "Bitte bestätige deine E-Mail-Adresse – ClimbConnect", html, text, ct);
    }

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
