using System.Security.Claims;
using ClimbConnect.API.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Services;

/// <summary>
/// Nimmt bei jeder Anfrage die aktuelle Rolle aus der Datenbank statt der Rolle im Token (#237).
///
/// Warum: Die Rolle steht beim Login im JWT, und der gilt 24 Stunden. Ohne diese Prüfung
/// hätte jemand, dem die Admin-Rechte entzogen wurden, mit seinem alten Token noch bis zu
/// einen Tag lang Admin-Zugriff. Umgekehrt wirkt ein neu vergebenes Admin-Recht sofort,
/// ohne neu anmelden. Tokens von gelöschten Konten werden abgelehnt.
/// Kosten: eine kleine Abfrage (nur die Rolle) pro Anfrage mit Token.
/// </summary>
public static class CurrentRoleCheck
{
    /// <summary>Für <see cref="JwtBearerEvents.OnTokenValidated"/>.</summary>
    public static async Task ApplyAsync(TokenValidatedContext context)
    {
        if (context.Principal?.Identity is not ClaimsIdentity identity ||
            !int.TryParse(identity.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var userId))
        {
            context.Fail("Token ohne gültige Benutzer-Id");
            return;
        }

        var db   = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
        var user = await db.Users.Where(u => u.Id == userId)
            .Select(u => new { u.Role, u.PasswordChangedUtc })
            .FirstOrDefaultAsync();
        if (user is null)
        {
            context.Fail("Das Konto existiert nicht mehr");
            return;
        }

        // Nach „Passwort vergessen“ (#435) gelten nur Anmeldungen ab dem Zurücksetzen.
        // Tokens ohne Ausstellungszeit (von vor dieser Änderung) sind dann ebenfalls ungültig.
        if (user.PasswordChangedUtc is { } changed)
        {
            var iat = long.TryParse(identity.FindFirst("iat")?.Value, out var s) ? s : 0;
            if (iat < new DateTimeOffset(DateTime.SpecifyKind(changed, DateTimeKind.Utc)).ToUnixTimeSeconds())
            {
                context.Fail("Anmeldung ist älter als die letzte Passwortänderung");
                return;
            }
        }
        var role = user.Role;

        // Rolle aus dem Token durch die aktuelle ersetzen
        foreach (var claim in identity.FindAll(identity.RoleClaimType).ToList())
            identity.RemoveClaim(claim);
        identity.AddClaim(new Claim(identity.RoleClaimType, role));
    }
}
