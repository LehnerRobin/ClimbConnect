using System.Security.Claims;
using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>Endpoints für Termine (Appointments) und Teilnahme-Verwaltung.</summary>
public static class AppointmentEndpoints
{
    /// <summary>
    /// Längster erlaubter Zeitraum für GET /api/appointments?from=&amp;to=. Ein Monatsraster im
    /// Kalender sind höchstens 6 Wochen plus Puffer – zwei Monate reichen also locker und
    /// verhindern, dass jemand mit einer Anfrage alle Termine auf einmal abruft.
    /// </summary>
    private static readonly TimeSpan MaxRange = TimeSpan.FromDays(62);

    public static void MapAppointmentEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/areas/{id:int}/appointments", async (int id, bool? all, ClaimsPrincipal user, AppDbContext db) =>
        {
            // Läuft gerade = gestartet und noch derselbe Tag (Wiener Zeit, #242)
            var (nowUtc, todayStartUtc) = RunningWindow();

            if (!await db.Areas.AnyAsync(a => a.Id == id)) return Results.NotFound();

            // Standardmäßig laufende und zukünftige Termine; mit ?all=true auch vergangene
            var cutoff = (all == true) ? DateTime.MinValue : todayStartUtc;

            // Der Endpoint ist öffentlich; ist jemand eingeloggt, wird mitgeliefert ob er teilnimmt
            int? currentUserId = user.GetUserId();

            var appointments = await db.Appointments
                .Where(a => a.AreaId == id && a.Date >= cutoff)
                .OrderBy(a => a.Date)
                .Select(a => new
                {
                    a.Id, a.AreaId, a.CreatedByUserId, a.Title, a.Date, a.MeetingPoint, a.Description,
                    a.MinParticipants, a.MaxParticipants, a.CreatedAtUtc,
                    ParticipantCount = a.AppointmentUsers.Count,
                    PresentCount     = a.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null),
                    IsRunning        = a.Date <= nowUtc && a.Date >= todayStartUtc,
                    IsCreator        = currentUserId != null && a.CreatedByUserId == currentUserId,
                    IsSubscribed     = currentUserId != null && a.AppointmentUsers.Any(au => au.UserId == currentUserId),
                    IsCheckedOut     = currentUserId != null && a.AppointmentUsers.Any(au => au.UserId == currentUserId && au.CheckedOutAtUtc != null)
                })
                .ToListAsync();
            return Results.Ok(appointments);
        })
        .WithName("GetAppointmentsByArea")
        .WithTags("Appointments");

                // Nächste Termine über ALLE Gebiete in einer einzigen Anfrage (für die Startseite)
        app.MapGet("/api/appointments/upcoming", async (int? limit, ClaimsPrincipal user, AppDbContext db) =>
        {
            // Läuft gerade = gestartet und noch derselbe Tag (Wiener Zeit, #242)
            var (nowUtc, todayStartUtc) = RunningWindow();

            // Standard: 10 Termine, mindestens 1, höchstens 50
            var take = Math.Clamp(limit ?? 10, 1, 50);

            // Öffentlich; ist jemand eingeloggt, wird mitgeliefert ob er teilnimmt
            int? currentUserId = user.GetUserId();

            var appointments = await db.Appointments
                .Where(a => a.Date >= todayStartUtc)
                .OrderBy(a => a.Date)
                .Take(take)
                .Select(a => new
                {
                    a.Id, a.AreaId, a.CreatedByUserId, a.Title, a.Date, a.MeetingPoint, a.Description,
                    a.MinParticipants, a.MaxParticipants, a.CreatedAtUtc,
                    AreaName         = a.Area.Name,
                    AreaLocation     = a.Area.Location,
                    ParticipantCount = a.AppointmentUsers.Count,
                    PresentCount     = a.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null),
                    IsRunning        = a.Date <= nowUtc && a.Date >= todayStartUtc,
                    IsCreator        = currentUserId != null && a.CreatedByUserId == currentUserId,
                    IsSubscribed     = currentUserId != null && a.AppointmentUsers.Any(au => au.UserId == currentUserId),
                    IsCheckedOut     = currentUserId != null && a.AppointmentUsers.Any(au => au.UserId == currentUserId && au.CheckedOutAtUtc != null)
                })
                .ToListAsync();
            return Results.Ok(appointments);
        })
        .WithName("GetUpcomingAppointments")
        .WithTags("Appointments");

        // Alle Termine in einem Zeitraum über ALLE Gebiete – auch vergangene (für den Terminkalender, #298)
        app.MapGet("/api/appointments", async (DateTimeOffset? from, DateTimeOffset? to, ClaimsPrincipal user, AppDbContext db) =>
        {
            // Läuft gerade = gestartet und noch derselbe Tag (Wiener Zeit, #242)
            var (nowUtc, todayStartUtc) = RunningWindow();

            if (from is null || to is null)
                return Results.BadRequest(new { error = "Bitte 'from' und 'to' angeben" });
            if (to <= from)
                return Results.BadRequest(new { error = "'to' muss nach 'from' liegen" });
            if (to - from > MaxRange)
                return Results.BadRequest(new { error = $"Der Zeitraum darf höchstens {MaxRange.TotalDays} Tage lang sein" });

            // Termine sind in UTC gespeichert (#198) → Grenzen ebenfalls in UTC vergleichen
            var fromUtc = from.Value.UtcDateTime;
            var toUtc   = to.Value.UtcDateTime;

            // Öffentlich; ist jemand eingeloggt, wird mitgeliefert ob er teilnimmt
            int? currentUserId = user.GetUserId();

            var appointments = await db.Appointments
                .Where(a => a.Date >= fromUtc && a.Date < toUtc)
                .OrderBy(a => a.Date)
                .Select(a => new
                {
                    a.Id, a.AreaId, a.CreatedByUserId, a.Title, a.Date, a.MeetingPoint, a.Description,
                    a.MinParticipants, a.MaxParticipants, a.CreatedAtUtc,
                    AreaName         = a.Area.Name,
                    AreaLocation     = a.Area.Location,
                    ParticipantCount = a.AppointmentUsers.Count,
                    PresentCount     = a.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null),
                    IsRunning        = a.Date <= nowUtc && a.Date >= todayStartUtc,
                    IsCreator        = currentUserId != null && a.CreatedByUserId == currentUserId,
                    IsSubscribed     = currentUserId != null && a.AppointmentUsers.Any(au => au.UserId == currentUserId),
                    IsCheckedOut     = currentUserId != null && a.AppointmentUsers.Any(au => au.UserId == currentUserId && au.CheckedOutAtUtc != null)
                })
                .ToListAsync();
            return Results.Ok(appointments);
        })
        .WithName("GetAppointmentsInRange")
        .WithTags("Appointments");

        // Alle Termine für den Admin-Bereich (#223): ohne Obergrenze und mit Ersteller,
        // damit der Admin nach User filtern und unpassende Termine finden kann.
        // Standardmäßig nur kommende Termine; mit ?all=true auch vergangene.
        app.MapGet("/api/admin/appointments", async (bool? all, AppDbContext db) =>
        {
            // Läuft gerade = gestartet und noch derselbe Tag (Wiener Zeit, #242)
            var (nowUtc, todayStartUtc) = RunningWindow();

            var cutoff = (all == true) ? DateTime.MinValue : todayStartUtc;

            var appointments = await db.Appointments
                .Where(a => a.Date >= cutoff)
                .OrderBy(a => a.Date)
                .Select(a => new
                {
                    a.Id, a.AreaId, a.CreatedByUserId, a.Title, a.Date, a.MeetingPoint, a.Description,
                    a.MinParticipants, a.MaxParticipants, a.CreatedAtUtc,
                    AreaName          = a.Area.Name,
                    AreaLocation      = a.Area.Location,
                    CreatedByUsername = a.CreatedBy.Username,
                    ParticipantCount  = a.AppointmentUsers.Count,
                    PresentCount     = a.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null),
                    IsRunning        = a.Date <= nowUtc && a.Date >= todayStartUtc
                })
                .ToListAsync();
            return Results.Ok(appointments);
        })
        .WithName("GetAdminAppointments")
        .WithTags("Appointments")
        .RequireAuthorization("Admin");

        // Eigene Termine: selbst erstellte UND beigetretene (für das Profil)
        app.MapGet("/api/appointments/me", async (bool? all, ClaimsPrincipal user, AppDbContext db) =>
        {
            // Läuft gerade = gestartet und noch derselbe Tag (Wiener Zeit, #242)
            var (nowUtc, todayStartUtc) = RunningWindow();

            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            // Standardmäßig laufende und zukünftige Termine; mit ?all=true auch vergangene
            var cutoff = (all == true) ? DateTime.MinValue : todayStartUtc;

            var appointments = await db.Appointments
                .Where(a => a.Date >= cutoff
                         && (a.CreatedByUserId == userId || a.AppointmentUsers.Any(au => au.UserId == userId)))
                .OrderBy(a => a.Date)
                .Select(a => new
                {
                    a.Id, a.AreaId, a.CreatedByUserId, a.Title, a.Date, a.MeetingPoint, a.Description,
                    a.MinParticipants, a.MaxParticipants, a.CreatedAtUtc,
                    AreaName         = a.Area.Name,
                    AreaLocation     = a.Area.Location,
                    ParticipantCount = a.AppointmentUsers.Count,
                    PresentCount     = a.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null),
                    IsRunning        = a.Date <= nowUtc && a.Date >= todayStartUtc,
                    IsCreator        = a.CreatedByUserId == userId,
                    IsSubscribed     = a.AppointmentUsers.Any(au => au.UserId == userId)
                })
                .ToListAsync();
            return Results.Ok(appointments);
        })
        .WithName("GetMyAppointments")
        .WithTags("Appointments")
        .RequireAuthorization("User");
        

        app.MapGet("/api/appointments/{id:int}", async (int id, string? scale, AppDbContext db) =>
        {
            var appointment = await db.Appointments
                .Include(a => a.AppointmentUsers)
                    .ThenInclude(au => au.User)
                .FirstOrDefaultAsync(a => a.Id == id);
            if (appointment is null) return Results.NotFound();

            var targetScale    = scale ?? "french";
            var participantIds = appointment.AppointmentUsers.Select(au => au.UserId).ToList();

            var avgGrade = GradeConversionService.Convert(await GroupAverageGradeAsync(db, participantIds), targetScale);

            return Results.Ok(new
            {
                appointment.Id,
                appointment.AreaId,
                appointment.CreatedByUserId,
                appointment.Title,
                appointment.Date,
                appointment.MeetingPoint,
                appointment.Description,
                appointment.MinParticipants,
                appointment.MaxParticipants,
                ParticipantCount = appointment.AppointmentUsers.Count,
                PresentCount     = appointment.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null),
                IsRunning        = AppTime.IsRunning(appointment.Date, DateTime.UtcNow),
                AverageGrade     = avgGrade,
                Participants     = appointment.AppointmentUsers.Select(au => new
                {
                    au.UserId,
                    au.User.Username,
                    au.Comment,
                    CheckedOut = au.CheckedOutAtUtc != null
                })
            });
        })
        .WithName("GetAppointmentById")
        .WithTags("Appointments");

        app.MapPost("/api/areas/{id:int}/appointments", async (int id, AppointmentDto dto, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            if (!await db.Areas.AnyAsync(a => a.Id == id)) return Results.NotFound();

            var currentUser = await db.Users.FindAsync(userId);
            if (currentUser is null) return Results.Unauthorized();

            var date  = AppTime.ToUtc(dto.Date);
            var error = Validate(dto.Title, date, dto.MinParticipants, dto.MaxParticipants, checkFuture: true);
            if (error is not null) return Results.BadRequest(new { error });

            var appointment = new Appointment
            {
                AreaId          = id,
                CreatedByUserId = userId,
                // Nötig: die Datenbank führt zusätzlich den Fremdschlüssel "CreatedById",
                // der nur über diese Navigation befüllt wird.
                CreatedBy       = currentUser,
                Title           = dto.Title.Trim(),
                Date            = date,
                MeetingPoint    = string.IsNullOrWhiteSpace(dto.MeetingPoint) ? null : dto.MeetingPoint.Trim(),
                Description     = string.IsNullOrWhiteSpace(dto.Description)  ? null : dto.Description.Trim(),
                MinParticipants = dto.MinParticipants ?? Appointment.DefaultMinParticipants,
                MaxParticipants = dto.MaxParticipants
            };

            // Wer einen Termin erstellt, ist automatisch dabei und zählt als erster Dude (#254)
            appointment.AppointmentUsers.Add(new AppointmentUser { UserId = userId, User = currentUser });

            db.Appointments.Add(appointment);
            await db.SaveChangesAsync();

            // Nur die Termin-Felder zurückgeben, nicht den Ersteller als ganze User-Entity
            return Results.Created($"/api/appointments/{appointment.Id}", new
            {
                appointment.Id, appointment.AreaId, appointment.CreatedByUserId,
                appointment.Title, appointment.Date, appointment.MeetingPoint, appointment.Description,
                appointment.MinParticipants, appointment.MaxParticipants, appointment.CreatedAtUtc,
                ParticipantCount = appointment.AppointmentUsers.Count
            });
        })
        .WithName("CreateAppointment")
        .WithTags("Appointments")
        .RequireAuthorization("User");

        app.MapPut("/api/appointments/{id:int}", async (int id, AppointmentDto dto, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var appointment = await db.Appointments.FindAsync(id);
            if (appointment is null) return Results.NotFound();

            // Nur Ersteller oder Admin darf bearbeiten
            if (appointment.CreatedByUserId != userId && !user.IsInRole("admin"))
                return Results.Forbid();

            // Gleiche Prüfung wie beim Anlegen. "Nicht in der Vergangenheit" nur, wenn das Datum
            // geändert wird – sonst ließe sich ein vergangener Termin nicht mehr korrigieren.
            var date  = AppTime.ToUtc(dto.Date);
            var error = Validate(dto.Title, date, dto.MinParticipants, dto.MaxParticipants,
                                 checkFuture: date != appointment.Date);
            if (error is not null) return Results.BadRequest(new { error });

            appointment.Title           = dto.Title.Trim();
            appointment.Date            = date;
            appointment.MeetingPoint    = string.IsNullOrWhiteSpace(dto.MeetingPoint)  ? null : dto.MeetingPoint.Trim();
            appointment.Description     = string.IsNullOrWhiteSpace(dto.Description)   ? null : dto.Description.Trim();
            appointment.MinParticipants = dto.MinParticipants ?? Appointment.DefaultMinParticipants;
            appointment.MaxParticipants = dto.MaxParticipants;

            await db.SaveChangesAsync();
            return Results.Ok(appointment);
        })
        .WithName("UpdateAppointment")
        .WithTags("Appointments")
        .RequireAuthorization("User");

        app.MapDelete("/api/appointments/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var appointment = await db.Appointments.FindAsync(id);
            if (appointment is null) return Results.NotFound();

            // Nur Ersteller oder Admin darf löschen
            if (appointment.CreatedByUserId != userId && !user.IsInRole("admin"))
                return Results.Forbid();

            // Pinnwand-Beiträge ausdrücklich mitlöschen (#245). In SQLite erledigt das auch der
            // Fremdschlüssel; so gilt es aber unabhängig von der Datenbank.
            db.PinnwandPosts.RemoveRange(db.PinnwandPosts.Where(p => p.AppointmentId == id));
            db.Appointments.Remove(appointment);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .WithName("DeleteAppointment")
        .WithTags("Appointments")
        .RequireAuthorization("User");

        app.MapPost("/api/appointments/{id:int}/subscribe", async (int id, AppointmentSubscribeDto dto, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var appointment = await db.Appointments
                .Include(a => a.AppointmentUsers)
                .FirstOrDefaultAsync(a => a.Id == id);
            if (appointment is null) return Results.NotFound();

            if (appointment.AppointmentUsers.Any(au => au.UserId == userId))
                return Results.Conflict(new { error = "Du nimmst bereits an dieser Session teil" });

            if (appointment.MaxParticipants.HasValue &&
                appointment.AppointmentUsers.Count >= appointment.MaxParticipants.Value)
                return Results.BadRequest(new { error = "Die Session ist bereits voll" });

            db.AppointmentUsers.Add(new AppointmentUser
            {
                AppointmentId = id,
                UserId        = userId,
                Comment       = string.IsNullOrWhiteSpace(dto.Comment) ? null : dto.Comment.Trim()
            });
            await db.SaveChangesAsync();
            return Results.Ok(new { message = "Erfolgreich beigetreten" });
        })
        .WithName("SubscribeToAppointment")
        .WithTags("Appointments")
        .RequireAuthorization("User");

        app.MapDelete("/api/appointments/{id:int}/subscribe", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var subscription = await db.AppointmentUsers
                .Include(au => au.Appointment)
                .FirstOrDefaultAsync(au => au.AppointmentId == id && au.UserId == userId);
            if (subscription is null) return Results.NotFound();

            // Der Ersteller bleibt dabei – statt auszutreten löscht er den Termin (#254)
            if (subscription.Appointment.CreatedByUserId == userId)
                return Results.BadRequest(new { error = "Du hast diese Session erstellt. Statt auszutreten kannst du sie löschen." });
            db.AppointmentUsers.Remove(subscription);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .WithName("UnsubscribeFromAppointment")
        .WithTags("Appointments")
        .RequireAuthorization("User");

        // Auschecken (#242): Teilnehmer eines laufenden Termins sagt "ich bin wieder weg".
        // Danach zählt er nicht mehr als anwesend. Nochmal aufrufen ändert nichts.
        app.MapPost("/api/appointments/{id:int}/checkout", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (user.GetUserId() is not int userId)
                return Results.Unauthorized();

            var subscription = await db.AppointmentUsers
                .Include(au => au.Appointment)
                .FirstOrDefaultAsync(au => au.AppointmentId == id && au.UserId == userId);
            if (subscription is null) return Results.NotFound();

            var now = DateTime.UtcNow;
            if (!AppTime.IsRunning(subscription.Appointment.Date, now))
                return Results.BadRequest(new { error = "Auschecken geht nur, solange die Session läuft." });

            subscription.CheckedOutAtUtc ??= now;
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .WithName("CheckoutFromAppointment")
        .WithTags("Appointments")
        .RequireAuthorization("User");
    }

    /// <summary>
    /// Gemeinsame Prüfung für Anlegen und Bearbeiten. Gibt die Fehlermeldung zurück
    /// oder null, wenn alles passt.
    /// </summary>
    private static string? Validate(string title, DateTime dateUtc, int? min, int? max, bool checkFuture)
    {
        if (string.IsNullOrWhiteSpace(title))
            return "Titel ist erforderlich";
        if (max.HasValue && (min ?? Appointment.DefaultMinParticipants) > max.Value)
            return "Minimale Teilnehmerzahl darf nicht größer als maximale Teilnehmerzahl sein";
        if (checkFuture && dateUtc < DateTime.UtcNow)
            return "Die Session darf nicht in der Vergangenheit liegen";
        return null;
    }

    /// <summary>
    /// Ø-Grad einer Gruppe: pro Teilnehmer der beste gekletterte Grad (ohne Projekte),
    /// davon der Durchschnitt über den Rang. Französisch oder null, wenn niemand etwas geklettert hat.
    /// </summary>
    public static async Task<string?> GroupAverageGradeAsync(AppDbContext db, IReadOnlyCollection<int> participantIds)
    {
        // Besten Grad pro Teilnehmer direkt per DB-Query — kein vollständiges Progresses-Load
        var grades = await db.Progresses
            .Where(p => participantIds.Contains(p.UserId)
                     && p.Status != "Projekt"
                     && p.Route.Grade != null)
            .Select(p => new { p.UserId, p.Route.Grade })
            .ToListAsync();

        var participantRanks = grades
            .GroupBy(p => p.UserId)
            .Select(g => g.Max(p => GradeConversionService.Rank(p.Grade)))
            .Where(r => r >= 0)
            .ToList();
        if (participantRanks.Count == 0) return null;

        var avgRank   = (int)Math.Round(participantRanks.Average());
        var allGrades = GradeConversionService.GetAllGrades();
        return avgRank < allGrades.Count ? allGrades[avgRank] : null;
    }

    /// <summary>"Jetzt" und Beginn des heutigen Tages (Wiener Zeit) als UTC – für "läuft gerade" (#242).</summary>
    private static (DateTime NowUtc, DateTime TodayStartUtc) RunningWindow()
    {
        var now = DateTime.UtcNow;
        return (now, AppTime.ViennaDaysUtc(0, 1, now).StartUtc);
    }
}
