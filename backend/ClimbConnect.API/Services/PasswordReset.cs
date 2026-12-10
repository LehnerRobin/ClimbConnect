using System.Net;
using ClimbConnect.API.Models;

namespace ClimbConnect.API.Services;

/// <summary>
/// „Passwort vergessen“ (#435): Rücksetz-Link per E-Mail. Gleiches Muster wie die E-Mail-Bestätigung –
/// zufälliger Token, in der Datenbank nur als SHA-256-Hash. Der Link gilt kürzer (1 Stunde), weil er
/// mehr Macht hat, und darf nur einmal verwendet werden.
/// </summary>
public static class PasswordReset
{
    /// <summary>So lange ist ein Rücksetz-Link gültig.</summary>
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);

    /// <summary>Frühestens nach dieser Zeit wird für dasselbe Konto erneut eine Mail verschickt.</summary>
    public static readonly TimeSpan ResendDelay = TimeSpan.FromMinutes(2);

    /// <summary>Gibt es einen Link, der jünger als <see cref="ResendDelay"/> ist? Dann keine neue Mail.</summary>
    public static bool RecentlySent(User user, DateTime nowUtc) =>
        user.PasswordResetExpiresUtc is { } expires && expires - Lifetime > nowUtc - ResendDelay;

    /// <summary>Erzeugt einen neuen Token (ersetzt einen alten Link) und gibt ihn zurück.</summary>
    public static string NewToken(User user, DateTime nowUtc)
    {
        var token = EmailVerification.NewRandomToken();
        user.PasswordResetTokenHash  = EmailVerification.Hash(token);
        user.PasswordResetExpiresUtc = nowUtc + Lifetime;
        return token;
    }

    /// <summary>
    /// Setzt das neue Passwort, macht den Link ungültig und beendet ältere Anmeldungen.
    /// Wer den Link aus dem Postfach geöffnet hat, besitzt die Adresse – deshalb gilt sie als bestätigt.
    /// </summary>
    public static void Apply(User user, string newPassword, DateTime nowUtc)
    {
        user.PasswordHash            = BCrypt.Net.BCrypt.HashPassword(newPassword);
        user.PasswordResetTokenHash  = null;
        user.PasswordResetExpiresUtc = null;
        user.EmailConfirmed          = true;
        // Auf Sekunden gekürzt, weil JWTs ihre Ausstellungszeit nur sekundengenau speichern –
        // so bleibt das direkt danach ausgestellte neue Token gültig
        user.PasswordChangedUtc      = new DateTime(nowUtc.Ticks - nowUtc.Ticks % TimeSpan.TicksPerSecond, DateTimeKind.Utc);
    }

    /// <summary>Schickt den Rücksetz-Link – immer an die im Konto gespeicherte Adresse.</summary>
    public static Task SendAsync(IEmailSender sender, User user, string token, string publicUrl, CancellationToken ct = default)
    {
        var link = $"{publicUrl}/passwort-neu?token={Uri.EscapeDataString(token)}";
        var name = WebUtility.HtmlEncode(user.Username);
        var html = $"""
            <p>Hallo {name},</p>
            <p>für dein ClimbConnect-Konto wurde ein neues Passwort angefordert:</p>
            <p><a href="{link}" style="display:inline-block;padding:10px 18px;background:#A8431B;color:#fff;border-radius:8px;text-decoration:none">Neues Passwort setzen</a></p>
            <p>Der Link gilt 1 Stunde und funktioniert nur einmal. Falls du das nicht warst, ignoriere diese E-Mail einfach – dein Passwort bleibt dann unverändert.</p>
            """;
        var text = $"Hallo {user.Username},\n\nfür dein ClimbConnect-Konto wurde ein neues Passwort angefordert:\n{link}\n\n" +
                   "Der Link gilt 1 Stunde und funktioniert nur einmal. Falls du das nicht warst, ignoriere diese E-Mail einfach – " +
                   "dein Passwort bleibt dann unverändert.";
        return sender.SendAsync(user.Email, user.Username, "Neues Passwort für ClimbConnect", html, text, ct);
    }
}
