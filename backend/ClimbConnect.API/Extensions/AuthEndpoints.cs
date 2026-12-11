using System.Security.Claims;
using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>Registrierungs- und Login-Endpoints.</summary>
public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/auth/register", async (RegisterDto dto, AppDbContext db, JwtService jwt,
            IEmailDomainChecker domains, IEmailSender mail, IConfiguration config, HttpRequest request,
            ILogger<Program> logger) =>
        {
            if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return Results.BadRequest(new { error = "Username, Email und Passwort sind erforderlich" });

            if (dto.Password.Length < 8)
                return Results.BadRequest(new { error = "Passwort muss mindestens 8 Zeichen lang sein" });

            if (await db.Users.AnyAsync(u => u.Email == dto.Email.ToLower()))
                return Results.Conflict(new { error = "E-Mail bereits vergeben", field = "email" });

            if (await db.Users.AnyAsync(u => u.Username == dto.Username))
                return Results.Conflict(new { error = "Username bereits vergeben", field = "username" });

            // Kann die Domain überhaupt Mails empfangen? Fängt Tippfehler wie "gmial.com" ab (#243)
            var domain = dto.Email.Trim().Split('@').Last();
            if (!await domains.CanReceiveMailAsync(domain))
                return Results.BadRequest(new { error = $"Die Domain „{domain}“ kann keine E-Mails empfangen – Tippfehler?", field = "email" });

            var user = new User
            {
                Username     = dto.Username.Trim(),
                Email        = dto.Email.ToLower().Trim(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                Role         = "user"
            };

            if (!EmailVerification.IsRequired(config))
            {
                db.Users.Add(user);
                await db.SaveChangesAsync();
                return Results.Ok(new { token = jwt.GenerateToken(user), user.Id, user.Username, user.Email, user.Role });
            }

            // Konto erst nach Klick auf den Link aktiv (#243) – deshalb hier noch kein Token
            user.EmailConfirmed = false;
            var confirmToken = EmailVerification.NewToken(user, DateTime.UtcNow);
            db.Users.Add(user);
            await db.SaveChangesAsync();

            var emailSent = await TrySendAsync(mail, user, confirmToken, EmailVerification.PublicUrl(config, request), logger);
            return Results.Ok(new { confirmationRequired = true, user.Email, emailSent });
        })
        .WithName("Register")
        .WithTags("Auth")
        .RequireRateLimiting(RateLimitPolicies.Auth);

        app.MapPost("/api/auth/login", async (LoginDto dto, AppDbContext db, JwtService jwt) =>
        {
            if (string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return Results.BadRequest(new { error = "E-Mail und Passwort sind erforderlich" });

            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower());
            if (user is null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                return Results.Unauthorized();

            // Erst nach dem Passwort prüfen – sonst verrät die Antwort, welche Adressen registriert sind
            if (!user.EmailConfirmed)
                return Results.Json(new
                {
                    error = "Bitte bestätige zuerst deine E-Mail-Adresse – schau in dein Postfach (auch im Spam-Ordner).",
                    code  = "email_not_confirmed"
                }, statusCode: StatusCodes.Status403Forbidden);

            return Results.Ok(new { token = jwt.GenerateToken(user), user.Id, user.Username, user.Email, user.Role });
        })
        .WithName("Login")
        .WithTags("Auth")
        .RequireRateLimiting(RateLimitPolicies.Auth);

        // Link aus der Bestätigungs-Mail (#243): bestätigt die Adresse und meldet direkt an
        app.MapPost("/api/auth/confirm-email", async (ConfirmEmailDto dto, AppDbContext db, JwtService jwt) =>
        {
            var hash = EmailVerification.Hash(dto.Token.Trim());
            var user = await db.Users.FirstOrDefaultAsync(u => u.EmailConfirmationTokenHash == hash);
            if (user is null)
                return Results.BadRequest(new { error = "Der Link ist ungültig oder wurde schon benutzt.", code = "invalid" });
            if (user.EmailConfirmationExpiresUtc < DateTime.UtcNow)
                return Results.BadRequest(new { error = "Der Link ist abgelaufen. Fordere einen neuen an.", code = "expired", user.Email });

            user.EmailConfirmed              = true;
            user.EmailConfirmationTokenHash  = null;
            user.EmailConfirmationExpiresUtc = null;
            await db.SaveChangesAsync();

            return Results.Ok(new { token = jwt.GenerateToken(user), user.Id, user.Username, user.Email, user.Role });
        })
        .WithName("ConfirmEmail")
        .WithTags("Auth")
        .RequireRateLimiting(RateLimitPolicies.Auth);

        // Bestätigungs-Mail erneut senden (#243). Antwortet immer gleich, damit man damit
        // nicht herausfinden kann, welche Adressen registriert sind.
        app.MapPost("/api/auth/resend-confirmation", async (ResendConfirmationDto dto, AppDbContext db,
            IEmailSender mail, IConfiguration config, HttpRequest request, ILogger<Program> logger) =>
        {
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower().Trim());
            if (user is { EmailConfirmed: false })
            {
                var token = EmailVerification.NewToken(user, DateTime.UtcNow);
                await db.SaveChangesAsync();
                await TrySendAsync(mail, user, token, EmailVerification.PublicUrl(config, request), logger);
            }
            return Results.Ok(new { message = "Falls ein unbestätigtes Konto mit dieser Adresse existiert, ist eine neue E-Mail unterwegs." });
        })
        .WithName("ResendConfirmation")
        .WithTags("Auth")
        .RequireRateLimiting(RateLimitPolicies.Auth);

        // Anmeldung auffrischen (#442): neues Token mit der aktuellen Rolle aus der Datenbank.
        // Das Frontend fragt das beim Start nach – so erscheint ein neu vergebenes Admin-Recht
        // im Menü ohne neue Anmeldung. Ungültige Anmeldungen bekommen hier 401.
        app.MapPost("/api/auth/refresh", async (ClaimsPrincipal principal, AppDbContext db, JwtService jwt) =>
        {
            if (principal.GetUserId() is not int userId) return Results.Unauthorized();
            var user = await db.Users.FindAsync(userId);
            if (user is null) return Results.Unauthorized();
            return Results.Ok(new { token = jwt.GenerateToken(user), user.Id, user.Username, user.Email, user.Role });
        })
        .WithName("RefreshSession")
        .WithTags("Auth")
        .RequireAuthorization("User");

        // „Passwort vergessen“ (#435): Link nur an die im Konto gespeicherte Adresse. Die Antwort ist
        // immer gleich, damit man damit nicht herausfinden kann, welche Adressen registriert sind.
        app.MapPost("/api/auth/forgot-password", async (ForgotPasswordDto dto, AppDbContext db,
            IEmailSender mail, IConfiguration config, HttpRequest request, ILogger<Program> logger) =>
        {
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower().Trim());
            var now  = DateTime.UtcNow;
            if (user is not null && !PasswordReset.RecentlySent(user, now))
            {
                var token = PasswordReset.NewToken(user, now);
                await db.SaveChangesAsync();
                try
                {
                    await PasswordReset.SendAsync(mail, user, token, EmailVerification.PublicUrl(config, request));
                }
                catch (Exception ex)
                {
                    // Nicht an den Aufrufer weitergeben (würde verraten, dass das Konto existiert);
                    // der Ausfall wird über /api/health/mail gemeldet (#423)
                    logger.LogError(ex, "Rücksetz-Mail an User {UserId} konnte nicht verschickt werden.", user.Id);
                }
            }
            return Results.Ok(new { message = "Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs." });
        })
        .WithName("ForgotPassword")
        .WithTags("Auth")
        .RequireRateLimiting(RateLimitPolicies.Auth);

        // Neues Passwort mit dem Link aus der Mail (#435): einmalig, 1 Stunde gültig, meldet direkt an
        app.MapPost("/api/auth/reset-password", async (ResetPasswordDto dto, AppDbContext db, JwtService jwt) =>
        {
            var hash = EmailVerification.Hash(dto.Token.Trim());
            var user = await db.Users.FirstOrDefaultAsync(u => u.PasswordResetTokenHash == hash);
            if (user is null)
                return Results.BadRequest(new { error = "Der Link ist ungültig oder wurde schon benutzt. Fordere einen neuen an.", code = "invalid" });
            if (user.PasswordResetExpiresUtc < DateTime.UtcNow)
                return Results.BadRequest(new { error = "Der Link ist abgelaufen. Fordere einen neuen an.", code = "expired" });

            PasswordReset.Apply(user, dto.NewPassword, DateTime.UtcNow);
            await db.SaveChangesAsync();

            return Results.Ok(new { token = jwt.GenerateToken(user), user.Id, user.Username, user.Email, user.Role });
        })
        .WithName("ResetPassword")
        .WithTags("Auth")
        .RequireRateLimiting(RateLimitPolicies.Auth);
    }

    /// <summary>
    /// Bestätigungs-Mail schicken; ein Fehler beim Versand bricht die Registrierung nicht ab –
    /// man kann die Mail ja erneut anfordern.
    /// </summary>
    internal static async Task<bool> TrySendAsync(IEmailSender mail, User user, string token, string publicUrl, ILogger logger)
    {
        try
        {
            await EmailVerification.SendAsync(mail, user, token, publicUrl);
            return true;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Bestätigungs-Mail an User {UserId} konnte nicht verschickt werden.", user.Id);
            return false;
        }
    }
}
