using System.Security.Claims;
using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>
/// Endpoints für Safety-Reports (#224). Ablauf:
/// 1. User meldet ein Problem zu Gebiet, Sektor oder Route → Status "Pending", nicht öffentlich.
/// 2. Admin prüft, passt bei Bedarf Text/Schweregrad/Zuordnung an und gibt frei ("Approved")
///    oder lehnt ab ("Rejected").
/// 3. Freigegebene Reports erscheinen als Warnung; ist das Problem behoben, schließt der
///    Admin sie ("Resolved", optional mit Notiz) – dann verschwindet die Warnung.
/// </summary>
public static class ReportEndpoints
{
    public static void MapReportEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/reports", async (ReportCreateDto dto, ClaimsPrincipal user, AppDbContext db, UploadStorage storage) =>
        {
            if (!int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Results.Unauthorized();

            if (!ReportConst.Severities.Contains(dto.Severity))
                return Results.BadRequest(new { error = "Severity muss Low, Medium oder High sein" });
            if (string.IsNullOrWhiteSpace(dto.Text))
                return Results.BadRequest(new { error = "Text ist erforderlich" });
            if (!string.IsNullOrWhiteSpace(dto.PhotoUrl) && !storage.IsOwnUpload(dto.PhotoUrl.Trim()))
                return Results.BadRequest(new { error = FeedbackEndpoints.PhotoUrlError });

            var targetError = await ValidateTargetAsync(db, dto.AreaId, dto.SectorId, dto.RouteId);
            if (targetError is not null) return Results.BadRequest(new { error = targetError });

            var report = new Report
            {
                UserId   = userId,
                AreaId   = dto.AreaId,
                SectorId = dto.SectorId,
                RouteId  = dto.RouteId,
                Text     = dto.Text.Trim(),
                PhotoUrl = string.IsNullOrWhiteSpace(dto.PhotoUrl) ? null : dto.PhotoUrl.Trim(),
                Severity = dto.Severity,
                Status   = ReportConst.Pending
            };
            db.Reports.Add(report);
            await db.SaveChangesAsync();
            return Results.Created($"/api/reports/{report.Id}", report);
        })
        .WithName("CreateReport")
        .WithTags("Reports")
        .RequireAuthorization("User");

        // Anzahl der wartenden Reports – für den Zähler im Admin-Menü (#320).
        // Eigener, schlanker Endpoint, weil das Menü ihn bei jeder Navigation abfragt.
        app.MapGet("/api/reports/pending-count", async (AppDbContext db) =>
            Results.Ok(new { Count = await db.Reports.CountAsync(r => r.Status == ReportConst.Pending) }))
        .WithName("GetPendingReportCount")
        .WithTags("Reports")
        .RequireAuthorization("Admin");

        // Alle Reports für die Prüfung im Admin-Bereich, optional nach Status gefiltert.
        // Wartende zuerst, danach die neuesten.
        app.MapGet("/api/reports", async (string? status, AppDbContext db) =>
        {
            if (status is not null && !ReportConst.Statuses.Contains(status))
                return Results.BadRequest(new { error = "Unbekannter Status" });

            var query = WithTargets(db.Reports.Include(r => r.User));
            if (status is not null) query = query.Where(r => r.Status == status);

            var reports = await query
                .OrderBy(r => r.Status == ReportConst.Pending ? 0 : 1)
                .ThenByDescending(r => r.CreatedAtUtc)
                .ToListAsync();

            return Results.Ok(reports.Select(r => new
            {
                r.Id, r.UserId, r.AreaId, r.SectorId, r.RouteId, r.Text, r.PhotoUrl,
                r.Severity, r.Status, r.CreatedAtUtc, r.ReviewedAtUtc, r.ResolvedAtUtc, r.ResolutionNote,
                // Null bei gelöschtem Konto (#316)
                User = r.User == null ? null : new { r.User.Id, r.User.Username },
                Target = DescribeTarget(r)
            }));
        })
        .WithName("GetReports")
        .WithTags("Reports")
        .RequireAuthorization("Admin");

        // Text, Schweregrad und Zuordnung anpassen (vor oder nach der Freigabe)
        app.MapPut("/api/reports/{id:int}", async (int id, ReportUpdateDto dto, AppDbContext db) =>
        {
            var report = await db.Reports.FindAsync(id);
            if (report is null) return Results.NotFound();
            if (!ReportConst.Severities.Contains(dto.Severity))
                return Results.BadRequest(new { error = "Severity muss Low, Medium oder High sein" });

            var targetError = await ValidateTargetAsync(db, dto.AreaId, dto.SectorId, dto.RouteId);
            if (targetError is not null) return Results.BadRequest(new { error = targetError });

            report.Text     = dto.Text.Trim();
            report.Severity = dto.Severity;
            report.AreaId   = dto.AreaId;
            report.SectorId = dto.SectorId;
            report.RouteId  = dto.RouteId;
            await db.SaveChangesAsync();
            return Results.Ok(report);
        })
        .WithName("UpdateReport")
        .WithTags("Reports")
        .RequireAuthorization("Admin");

        // Freigeben, ablehnen, als behoben schließen oder zurück auf "wartet"
        app.MapPut("/api/reports/{id:int}/status", async (int id, ReportStatusUpdateDto dto, AppDbContext db) =>
        {
            var report = await db.Reports.FindAsync(id);
            if (report is null) return Results.NotFound();
            if (!ReportConst.Statuses.Contains(dto.Status))
                return Results.BadRequest(new { error = "Status muss Pending, Approved, Rejected oder Resolved sein" });

            var now = DateTime.UtcNow;
            report.Status = dto.Status;
            switch (dto.Status)
            {
                case ReportConst.Approved or ReportConst.Rejected:
                    report.ReviewedAtUtc  = now;
                    report.ResolvedAtUtc  = null;
                    report.ResolutionNote = null;
                    break;
                case ReportConst.Resolved:
                    report.ReviewedAtUtc ??= now;
                    report.ResolvedAtUtc  = now;
                    report.ResolutionNote = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim();
                    break;
                default: // Pending
                    report.ReviewedAtUtc  = null;
                    report.ResolvedAtUtc  = null;
                    report.ResolutionNote = null;
                    break;
            }
            await db.SaveChangesAsync();
            return Results.Ok(report);
        })
        .WithName("UpdateReportStatus")
        .WithTags("Reports")
        .RequireAuthorization("Admin");

        // Report endgültig löschen (z. B. Spam), samt Foto (#238)
        app.MapDelete("/api/reports/{id:int}", async (int id, AppDbContext db,
            UploadStorage storage, ILogger<Program> logger) =>
        {
            var report = await db.Reports.FindAsync(id);
            if (report is null) return Results.NotFound();

            db.Reports.Remove(report);
            await db.SaveChangesAsync();
            await storage.DeleteUnusedAsync(db, [report.PhotoUrl], logger);
            return Results.NoContent();
        })
        .WithName("DeleteReport")
        .WithTags("Reports")
        .RequireAuthorization("Admin");

        // Warnungen im Gebiet: zum Gebiet selbst, zu seinen Sektoren und Routen.
        // Wer eingeloggt ist, sieht zusätzlich seine eigenen noch wartenden Meldungen ("wird geprüft").
        app.MapGet("/api/areas/{id:int}/reports", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (!await db.Areas.AnyAsync(a => a.Id == id)) return Results.NotFound();
            var userId = CurrentUserId(user);

            var reports = await WithTargets(db.Reports)
                .Where(r => r.AreaId == id
                         || (r.Sector != null && r.Sector.AreaId == id)
                         || (r.Route != null && r.Route.Sector.AreaId == id))
                .Where(r => r.Status == ReportConst.Approved || (r.Status == ReportConst.Pending && r.UserId == userId))
                .ToListAsync();

            return Results.Ok(ToPublic(reports, userId));
        })
        .WithName("GetReportsByArea")
        .WithTags("Reports");

        // Warnungen bei einer Route: zur Route selbst, zu ihrem Sektor und zum ganzen Gebiet
        app.MapGet("/api/routes/{id:int}/reports", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var route = await db.Routes.Include(r => r.Sector).FirstOrDefaultAsync(r => r.Id == id);
            if (route is null) return Results.NotFound();
            var userId = CurrentUserId(user);

            var reports = await WithTargets(db.Reports)
                .Where(r => r.RouteId == id || r.SectorId == route.SectorId || r.AreaId == route.Sector.AreaId)
                .Where(r => r.Status == ReportConst.Approved || (r.Status == ReportConst.Pending && r.UserId == userId))
                .ToListAsync();

            return Results.Ok(ToPublic(reports, userId));
        })
        .WithName("GetReportsByRoute")
        .WithTags("Reports");
    }

    /// <summary>
    /// Prüft das Ziel eines Reports: genau eines von Gebiet, Sektor oder Route, und es muss existieren.
    /// </summary>
    /// <returns>Fehlermeldung oder null, wenn alles passt.</returns>
    private static async Task<string?> ValidateTargetAsync(AppDbContext db, int? areaId, int? sectorId, int? routeId)
    {
        var count = (areaId is null ? 0 : 1) + (sectorId is null ? 0 : 1) + (routeId is null ? 0 : 1);
        if (count != 1)
            return "Genau eines von Gebiet, Sektor oder Route muss angegeben werden";
        if (areaId is not null && !await db.Areas.AnyAsync(a => a.Id == areaId))
            return "Area nicht gefunden";
        if (sectorId is not null && !await db.Sectors.AnyAsync(s => s.Id == sectorId))
            return "Sektor nicht gefunden";
        if (routeId is not null && !await db.Routes.AnyAsync(r => r.Id == routeId))
            return "Route nicht gefunden";
        return null;
    }

    /// <summary>Lädt Gebiet, Sektor und Route mit, damit das Ziel mit Namen beschrieben werden kann.</summary>
    private static IQueryable<Report> WithTargets(IQueryable<Report> query) => query
        .Include(r => r.Area)
        .Include(r => r.Sector!).ThenInclude(s => s.Area)
        .Include(r => r.Route!).ThenInclude(rt => rt.Sector).ThenInclude(s => s.Area);

    /// <summary>
    /// Beschreibt das Ziel eines Reports für die Anzeige: Typ, Id, Name und Pfad
    /// ("Gebiet › Sektor › Route") sowie das Gebiet für Links im Frontend.
    /// </summary>
    private static object DescribeTarget(Report r)
    {
        if (r.Route is not null)
            return new { Type = "route", Id = r.Route.Id, Name = r.Route.Name, AreaId = r.Route.Sector.AreaId,
                         Path = $"{r.Route.Sector.Area.Name} › {r.Route.Sector.Name} › {r.Route.Name}" };
        if (r.Sector is not null)
            return new { Type = "sector", Id = r.Sector.Id, Name = r.Sector.Name, AreaId = r.Sector.AreaId,
                         Path = $"{r.Sector.Area.Name} › {r.Sector.Name}" };
        return new { Type = "area", Id = r.Area?.Id ?? 0, Name = r.Area?.Name ?? "", AreaId = r.Area?.Id ?? 0,
                     Path = r.Area?.Name ?? "" };
    }

    /// <summary>
    /// Öffentliche Form: ohne Verfasser (die Warnung ist vom Team geprüft), schwerste zuerst.
    /// IsOwn markiert die eigenen noch wartenden Meldungen.
    /// </summary>
    private static IEnumerable<object> ToPublic(List<Report> reports, int? userId) => reports
        .OrderBy(r => r.Status == ReportConst.Approved ? 0 : 1)
        .ThenBy(r => Array.IndexOf(ReportConst.Severities, r.Severity) * -1)
        .ThenByDescending(r => r.CreatedAtUtc)
        .Select(r => (object)new
        {
            r.Id, r.Text, r.Severity, r.PhotoUrl, r.Status, r.CreatedAtUtc, r.ReviewedAtUtc,
            IsOwn  = userId is not null && r.UserId == userId,
            Target = DescribeTarget(r)
        });

    /// <summary>Id des eingeloggten Users oder null – die Lese-Endpoints sind auch ohne Login erreichbar.</summary>
    private static int? CurrentUserId(ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
