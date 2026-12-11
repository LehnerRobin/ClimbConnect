using System.Security.Claims;
using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>Endpoints für Benutzerprofile, Statistiken und die Benutzerliste.</summary>
public static class UserEndpoints
{
    public static void MapUserEndpoints(this IEndpointRouteBuilder app)
    {
        // Eigenes Profil abrufen
        app.MapGet("/api/users/me", async (ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var u = await db.Users.FindAsync(userId);
            if (u is null) return Results.NotFound();

            return Results.Ok(new
            {
                u.Id, u.Username, u.Email, u.Role,
                u.Bio, u.PreferredGradeScale,
                MemberSince = u.CreatedAtUtc.ToString("yyyy-MM-dd")
            });
        })
        .WithName("GetOwnProfile")
        .WithTags("Users")
        .RequireAuthorization("User");

        // Eigenes Profil bearbeiten (Bio und bevorzugte Gradskala)
        app.MapPut("/api/users/me/profile", async (UserProfileUpdateDto dto, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var u = await db.Users.FindAsync(userId);
            if (u is null) return Results.NotFound();

            var validScales = new[] { "french", "uiaa", "american" };
            if (!string.IsNullOrWhiteSpace(dto.PreferredGradeScale) &&
                !validScales.Contains(dto.PreferredGradeScale.ToLower()))
                return Results.BadRequest(new { error = "PreferredGradeScale muss french, uiaa oder american sein" });

            u.Bio                 = string.IsNullOrWhiteSpace(dto.Bio) ? null : dto.Bio.Trim();
            u.PreferredGradeScale = string.IsNullOrWhiteSpace(dto.PreferredGradeScale)
                                    ? null : dto.PreferredGradeScale.ToLower().Trim();

            await db.SaveChangesAsync();
            return Results.Ok(new
            {
                u.Id, u.Username, u.Email, u.Role,
                u.Bio, u.PreferredGradeScale
            });
        })
        .WithName("UpdateOwnProfile")
        .WithTags("Users")
        .RequireAuthorization("User");

        // Statistiken eines Users (öffentlich)
        app.MapGet("/api/users/{id:int}/stats", async (int id, string? scale, AppDbContext db) =>
        {
            if (!await db.Users.AnyAsync(u => u.Id == id)) return Results.NotFound();

            var progresses = await db.Progresses
                .Where(p => p.UserId == id)
                .Include(p => p.Route)
                    .ThenInclude(r => r.Sector)
                        .ThenInclude(s => s.Area)
                .ToListAsync();

            var ascents  = progresses.Where(p => p.Status != "Projekt").ToList();
            var projects = progresses.Where(p => p.Status == "Projekt").ToList();

            // Grad-Entwicklung pro Klettertag (#253): ein Tag = alle Begehungen dieses Datums.
            // Projekte zählen nicht; eine Route, die am selben Tag mehrmals geklettert wurde, zählt einmal.
            // Durchschnitt und Peak laufen über den Rang in der Grad-Tabelle (höher = schwerer).
            var targetScale = scale ?? "french";
            var climbingDays = ascents
                .Where(p => GradeConversionService.Rank(p.Route.Grade) >= 0)
                .GroupBy(p => p.Date)
                .OrderBy(g => g.Key)
                .Select(g =>
                {
                    var routes = g.Select(p => p.Route).DistinctBy(r => r.Id).ToList();
                    var averageRank = routes.Average(r => GradeConversionService.Rank(r.Grade));
                    var peak = routes
                        .OrderByDescending(r => GradeConversionService.Rank(r.Grade))
                        .ThenBy(r => r.Name)
                        .First();
                    return new
                    {
                        Date          = g.Key.ToString("yyyy-MM-dd"),
                        Routes        = routes.Count,
                        // Kommazahl für die Höhe im Diagramm, dazu der nächstliegende Grad zum Anzeigen
                        AverageRank   = Math.Round(averageRank, 2),
                        AverageGrade  = GradeConversionService.Convert(
                            GradeConversionService.GetGrades()[(int)Math.Round(averageRank)].French, targetScale),
                        PeakRank      = GradeConversionService.Rank(peak.Grade),
                        PeakGrade     = GradeConversionService.Convert(peak.Grade, targetScale),
                        PeakRouteId   = peak.Id,
                        PeakRouteName = peak.Name
                    };
                })
                .ToList();

            // Besuche pro Gebiet: Anzahl verschiedener Tage mit mindestens einem Eintrag im Gebiet.
            // Projekte zählen mit – wer es probiert hat, war auch dort.
            var areaVisits = progresses
                .GroupBy(p => new { p.Route.Sector.Area.Id, p.Route.Sector.Area.Name })
                .Select(g => new
                {
                    AreaId   = g.Key.Id,
                    AreaName = g.Key.Name,
                    Visits   = g.Select(p => p.Date).Distinct().Count()
                })
                .OrderByDescending(v => v.Visits)
                .ThenBy(v => v.AreaName)
                .ToList();

            // Lieblingsgebiet: Gebiet mit den meisten Besuchen, bei Gleichstand alle (z. B. "Traunstein, Hirschwand")
            var maxVisits = areaVisits.FirstOrDefault()?.Visits ?? 0;
            var favoriteArea = areaVisits.Count == 0
                ? null
                : string.Join(", ", areaVisits.Where(v => v.Visits == maxVisits).Select(v => v.AreaName));

            // ── Grad-Pyramide und Begehungsarten (#356) ─────────────────────────
            // Gezählt werden Routen, nicht Einträge: pro Route zählt die beste Begehung
            // (Onsight vor Flash vor Rotpunkt). Wer eine Route erst flasht und später onsight
            // eingetragen hat (z. B. Tippfehler), bekommt sie einmal als Onsight.
            var bestPerRoute = ascents
                .GroupBy(p => p.RouteId)
                .Select(g => g.OrderByDescending(p => StyleOrder(p.Status)).First())
                .ToList();

            var gradePyramid = bestPerRoute
                .Where(p => GradeConversionService.Rank(p.Route.Grade) >= 0)
                // Nach dem Grad in der Ziel-Skala gruppieren: mehrere franz. Grade können in
                // UIAA denselben Grad ergeben und sollen dann einen Balken bilden
                .GroupBy(p => GradeConversionService.Convert(p.Route.Grade, targetScale) ?? p.Route.Grade!)
                .Select(g => new
                {
                    Grade    = g.Key,
                    Rank     = g.Max(p => GradeConversionService.Rank(p.Route.Grade)),
                    Total    = g.Count(),
                    Onsight  = g.Count(p => p.Status == "Onsight"),
                    Flash    = g.Count(p => p.Status == "Flash"),
                    Redpoint = g.Count(p => p.Status == "Rotpunkt")
                })
                .OrderByDescending(g => g.Rank)   // schwerster Grad oben – die Spitze der Pyramide
                .ToList();

            var styleSplit = new
            {
                Onsight  = bestPerRoute.Count(p => p.Status == "Onsight"),
                Flash    = bestPerRoute.Count(p => p.Status == "Flash"),
                Redpoint = bestPerRoute.Count(p => p.Status == "Rotpunkt")
            };

            // Offene Projekte: Routen mit Projekt-Eintrag, die noch nicht geklettert wurden
            var climbedRouteIds = bestPerRoute.Select(p => p.RouteId).ToHashSet();
            var projectRoutes = projects
                .Where(p => !climbedRouteIds.Contains(p.RouteId))
                .GroupBy(p => p.RouteId)
                .Select(g =>
                {
                    var route = g.First().Route;
                    return new
                    {
                        RouteId     = route.Id,
                        RouteName   = route.Name,
                        Grade       = GradeConversionService.Convert(route.Grade, targetScale),
                        AreaId      = route.Sector.Area.Id,
                        AreaName    = route.Sector.Area.Name,
                        Attempts    = g.Sum(p => p.Attempts),
                        LastTried   = g.Max(p => p.Date).ToString("yyyy-MM-dd"),
                        Rank        = GradeConversionService.Rank(route.Grade)
                    };
                })
                .OrderByDescending(p => p.LastTried)
                .ThenByDescending(p => p.Rank)
                .ToList();

            return Results.Ok(new
            {
                TotalClimbed     = ascents.Count,
                OpenProjects     = projects.Count,
                FavoriteArea     = favoriteArea,
                ClimbingDays     = climbingDays,
                AreaVisits       = areaVisits,
                GradePyramid     = gradePyramid,
                StyleSplit       = styleSplit,
                ProjectRoutes    = projectRoutes
            });
        })
        .WithName("GetUserStats")
        .WithTags("Users");

        // Eigene vergangene Sessions (#242) – nur für den User selbst, neueste zuerst
        app.MapGet("/api/users/me/sessions", async (string? scale, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var targetScale = scale ?? "french";
            var sessions = await db.ClimbingSessions
                .Where(s => s.UserId == userId)
                .OrderByDescending(s => s.Date)
                .ToListAsync();

            return Results.Ok(sessions.Select(s => new
            {
                s.Id, s.Title, s.AreaId, s.AreaName, s.Date, s.MeetingPoint, s.Description,
                s.ParticipantCount,
                Participants = s.ParticipantNames.Split(", ", StringSplitOptions.RemoveEmptyEntries),
                AverageGrade = GradeConversionService.Convert(s.AverageGrade, targetScale),
                s.WasCreator, s.CheckedOut
            }));
        })
        .WithName("GetMySessions")
        .WithTags("Users")
        .RequireAuthorization("User");

        // Öffentliches Profil: letzte Begehungen
        app.MapGet("/api/users/{id:int}/profile", async (int id, string? scale, AppDbContext db) =>
        {
            var user = await db.Users.FindAsync(id);
            if (user is null) return Results.NotFound();

            var targetScale = scale ?? "french";

            var recentAscents = await db.Progresses
                .Where(p => p.UserId == id && p.Status != "Projekt")
                .Include(p => p.Route)
                    .ThenInclude(r => r.Sector)
                        .ThenInclude(s => s.Area)
                .OrderByDescending(p => p.Date)
                .Take(10)
                .Select(p => new
                {
                    RouteName = p.Route.Name,
                    Grade     = GradeConversionService.Convert(p.Route.Grade, targetScale),
                    Area      = p.Route.Sector.Area.Name,
                    p.Date,
                    p.Status
                })
                .ToListAsync();

            return Results.Ok(new
            {
                user.Id,
                user.Username,
                MemberSince   = user.CreatedAtUtc.ToString("yyyy-MM-dd"),
                RecentAscents = recentAscents
            });
        })
        .WithName("GetUserProfile")
        .WithTags("Users");

        // Passwort ändern
        app.MapPut("/api/users/me/password", async (ChangePasswordDto dto, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var u = await db.Users.FindAsync(userId);
            if (u is null) return Results.NotFound();

            if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, u.PasswordHash))
                return Results.BadRequest(new { error = "Aktuelles Passwort ist falsch" });

            u.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .WithName("ChangePassword")
        .WithTags("Users")
        .RequireAuthorization("User");

        // Eigenes Konto löschen (#232, Recht auf Löschung nach DSGVO). Body: { "password": "..." }
        app.MapDelete("/api/users/me", async ([FromBody] DeleteAccountDto dto, ClaimsPrincipal user,
            AppDbContext db, UploadStorage storage, ILogger<Program> logger) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var u = await db.Users.FindAsync(userId);
            if (u is null) return Results.NotFound();

            if (!BCrypt.Net.BCrypt.Verify(dto.Password, u.PasswordHash))
                return Results.BadRequest(new { error = "Das Passwort ist falsch." });

            // Ohne Admin könnte niemand mehr Gebiete und Routen pflegen
            if (u.Role == "admin" && await db.Users.CountAsync(x => x.Role == "admin") <= 1)
                return Results.Conflict(new { error = "Du bist der letzte Admin und kannst dein Konto nicht löschen." });

            var photoUrls = await DeleteUserDataAsync(db, userId);
            await storage.DeleteUnusedAsync(db, photoUrls, logger);
            return Results.NoContent();
        })
        .WithName("DeleteOwnAccount")
        .WithTags("Users")
        .RequireAuthorization("User");

        // Benutzerliste (öffentlich)
        app.MapGet("/api/users", async (AppDbContext db) =>
        {
            var users = await db.Users
                .OrderBy(u => u.Username)
                .Select(u => new { u.Id, u.Username, MemberSince = u.CreatedAtUtc.ToString("yyyy-MM-dd") })
                .ToListAsync();
            return Results.Ok(users);
        })
        .WithName("GetUsers")
        .WithTags("Users");

        // Admin: alle Benutzer mit Rolle (#237) – ohne E-Mail, die braucht man zum Verwalten nicht
        app.MapGet("/api/admin/users", async (AppDbContext db) =>
        {
            var users = await db.Users
                .OrderBy(u => u.Username)
                .Select(u => new { u.Id, u.Username, u.Role, u.EmailConfirmed, MemberSince = u.CreatedAtUtc.ToString("yyyy-MM-dd") })
                .ToListAsync();
            return Results.Ok(users);
        })
        .WithName("GetUsersWithRoles")
        .WithTags("Users")
        .RequireAuthorization("Admin");

        // Admin: Bestätigungsmail erneut senden (#469) – z. B. wenn ein neues Teammitglied die Mail
        // nicht gefunden hat. Die Adresse bleibt beim Admin unsichtbar; 2 Minuten Sperre gegen Mehrfachversand.
        app.MapPost("/api/admin/users/{id:int}/resend-confirmation", async (int id, AppDbContext db,
            IEmailSender mail, IConfiguration config, HttpRequest request, ILogger<Program> logger) =>
        {
            var user = await db.Users.FindAsync(id);
            if (user is null) return Results.NotFound();
            if (user.EmailConfirmed)
                return Results.Conflict(new { error = "Dieses Konto ist schon bestätigt." });

            var now = DateTime.UtcNow;
            if (EmailVerification.RecentlySent(user, now))
                return Results.Json(new { error = "Gerade erst verschickt – bitte 2 Minuten warten." }, statusCode: StatusCodes.Status429TooManyRequests);

            var token = EmailVerification.NewToken(user, now);
            await db.SaveChangesAsync();
            if (!await AuthEndpoints.TrySendAsync(mail, user, token, EmailVerification.PublicUrl(config, request), logger))
                return Results.Json(new { error = "Die Mail konnte nicht verschickt werden – Mailversand prüfen." }, statusCode: StatusCodes.Status503ServiceUnavailable);

            return Results.Ok(new { message = "Bestätigungsmail verschickt." });
        })
        .WithName("AdminResendConfirmation")
        .WithTags("Users")
        .RequireAuthorization("Admin");

        // Admin: Admin-Rechte vergeben oder entziehen (#237). Body: { "role": "admin" | "user" }
        // Wirkt sofort – die Rolle wird bei jeder Anfrage aus der Datenbank gelesen (CurrentRoleCheck).
        app.MapPut("/api/admin/users/{id:int}/role", async (int id, AdminRoleUpdateDto dto, AppDbContext db) =>
        {
            var role = dto.Role.Trim().ToLowerInvariant();
            if (role is not ("admin" or "user"))
                return Results.BadRequest(new { error = "Die Rolle muss \"admin\" oder \"user\" sein." });

            var target = await db.Users.FindAsync(id);
            if (target is null) return Results.NotFound();

            // Ohne Admin könnte niemand mehr Gebiete und Routen pflegen (gleiche Regel wie beim Konto löschen)
            if (target.Role == "admin" && role == "user" && await db.Users.CountAsync(u => u.Role == "admin") <= 1)
                return Results.Conflict(new { error = "Das ist der letzte Admin – die Rechte können nicht entzogen werden." });

            target.Role = role;
            await db.SaveChangesAsync();
            return Results.Ok(new { target.Id, target.Username, target.Role });
        })
        .WithName("SetUserRole")
        .WithTags("Users")
        .RequireAuthorization("Admin");
    }

    /// <summary>
    /// Löscht ein Konto mit allen zugehörigen Daten in einer Transaktion: Begehungen, Teilnahmen,
    /// eigene Termine (samt deren Teilnehmern und Pinnwand), eigene Pinnwand-Beiträge, Feedback
    /// sowie wartende und abgelehnte Reports. Geprüfte Warnungen bleiben ohne Bezug zur Person (#316). Gibt die Foto-Links der gelöschten Feedback-Einträge und Reports zurück – die
    /// Dateien löscht der Aufrufer danach.
    /// Kopien in gemeldeten Fällen (#264) bleiben absichtlich bis zum Ablauf der 30 Tage erhalten
    /// (Schutz vor Missbrauch, sonst könnte man sich durch Löschen des Kontos der Meldung entziehen).
    /// </summary>
    internal static async Task<List<string?>> DeleteUserDataAsync(AppDbContext db, int userId)
    {
        var feedback = await db.Feedback.Where(f => f.UserId == userId).ToListAsync();
        var reports  = await db.Reports.Where(r => r.UserId == userId).ToListAsync();

        // Geprüfte Warnungen (freigegeben oder schon behoben) bleiben – das Problem am Fels
        // besteht ja weiter. Sie werden nur von der Person gelöst (#316). Wartende und
        // abgelehnte Meldungen sind reine Daten der Person und werden gelöscht.
        var keptReports = reports.Where(r => r.Status is ReportConst.Approved or ReportConst.Resolved).ToList();
        foreach (var r in keptReports) r.UserId = null;
        reports = reports.Except(keptReports).ToList();

        var photoUrls = feedback.Select(f => f.PhotoUrl).Concat(reports.Select(r => r.PhotoUrl)).ToList();

        // Eigene Termine verschwinden mit allem, was daran hängt
        var ownAppointmentIds = await db.Appointments
            .Where(a => a.CreatedByUserId == userId).Select(a => a.Id).ToListAsync();

        // Ausdrücklich löschen statt auf Cascade zu vertrauen – gilt so für jede Datenbank
        db.PinnwandPosts.RemoveRange(db.PinnwandPosts.Where(p => p.UserId == userId || ownAppointmentIds.Contains(p.AppointmentId)));
        db.AppointmentUsers.RemoveRange(db.AppointmentUsers.Where(au => au.UserId == userId || ownAppointmentIds.Contains(au.AppointmentId)));
        db.Appointments.RemoveRange(db.Appointments.Where(a => a.CreatedByUserId == userId));
        db.Progresses.RemoveRange(db.Progresses.Where(p => p.UserId == userId));
        db.FavoriteAreas.RemoveRange(db.FavoriteAreas.Where(f => f.UserId == userId));
        db.ClimbingSessions.RemoveRange(db.ClimbingSessions.Where(s => s.UserId == userId));
        db.Feedback.RemoveRange(feedback);
        db.Reports.RemoveRange(reports);
        db.Users.Remove(await db.Users.FirstAsync(u => u.Id == userId));

        await db.SaveChangesAsync();
        return photoUrls;
    }

    /// <summary>
    /// Rangfolge der Begehungsarten für die Grad-Pyramide (#356): Onsight ist die beste,
    /// dann Flash, dann Rotpunkt. Projekte und Unbekanntes zählen nicht.
    /// </summary>
    public static int StyleOrder(string status) => status switch
    {
        "Onsight"  => 3,
        "Flash"    => 2,
        "Rotpunkt" => 1,
        _          => 0
    };
}
