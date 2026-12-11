using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;
using Route = ClimbConnect.API.Models.Route;

namespace ClimbConnect.API.Extensions;

/// <summary>Endpoints für Kletterrouten.</summary>
public static class RouteEndpoints
{
    public static void MapRouteEndpoints(this IEndpointRouteBuilder app)
    {
        // Globale Routen-Suche über alle Sektoren.
        // Liefert zusätzlich Gebiet (AreaId, AreaName), damit die Suchtreffer im Frontend
        // ohne weitere Anfragen „Gebiet · Sektor" anzeigen können.
        // Filter (#240), alle optional und kombinierbar mit "search":
        //   minGrade/maxGrade – französische Grade, verglichen über den Rang der Grad-Tabelle
        //   style             – Stil, ohne Groß-/Kleinschreibung
        //   minLength/maxLength – Länge in Metern
        app.MapGet("/api/routes", async (string? search, string? scale,
            string? minGrade, string? maxGrade, string? style, int? minLength, int? maxLength,
            int? page, int? pageSize, AppDbContext db) =>
        {
            var filterError = ValidateFilter(minGrade, maxGrade, minLength, maxLength);
            if (filterError is not null) return Results.BadRequest(new { error = filterError });

            var (p, ps) = Paging.Normalize(page, pageSize);

            var query = db.Routes
                .Include(r => r.Sector)
                .ThenInclude(s => s.Area)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(r =>
                    r.Name.ToLower().Contains(term) ||
                    (r.Description != null && r.Description.ToLower().Contains(term)));
            }

            // Grad: Grade werden als Text gespeichert ("6a+"). Der Vergleich "zwischen 6a und 6b"
            // geht deshalb über die Grad-Tabelle – alle Grade von Rang "von" bis Rang "bis".
            if (minGrade is not null || maxGrade is not null)
            {
                var allGrades = GradeConversionService.GetAllGrades();
                var fromRank  = minGrade is null ? 0 : GradeConversionService.Rank(minGrade);
                var toRank    = maxGrade is null ? allGrades.Count - 1 : GradeConversionService.Rank(maxGrade);
                var allowed   = allGrades.Skip(fromRank).Take(toRank - fromRank + 1).ToList();
                query = query.Where(r => r.Grade != null && allowed.Contains(r.Grade));
            }

            if (!string.IsNullOrWhiteSpace(style))
            {
                var wanted = style.Trim().ToLower();
                query = query.Where(r => r.Style != null && r.Style.ToLower() == wanted);
            }

            // Routen ohne Längenangabe fallen bei einem Längenfilter heraus
            if (minLength is not null) query = query.Where(r => r.LengthMeters != null && r.LengthMeters >= minLength);
            if (maxLength is not null) query = query.Where(r => r.LengthMeters != null && r.LengthMeters <= maxLength);

            var total  = await query.CountAsync();
            var routes = await query
                .OrderBy(r => r.Name)
                .TakePage(p, ps)
                .ToListAsync();
            var warnings = await WarningSeveritiesAsync(db, routes.Select(r => r.Id).ToList());

            var items = routes.Select(r => new
            {
                r.Id, r.SectorId,
                SectorName = r.Sector.Name,
                r.Sector.AreaId,
                AreaName   = r.Sector.Area.Name,
                r.Name,
                Grade      = GradeConversionService.Convert(r.Grade, scale ?? "french"),
                r.LengthMeters, r.Style, r.Description, r.CreatedAtUtc,
                // Für Symbole in der Liste (#317)
                HasTopoLine     = r.TopoLine != null,
                WarningSeverity = warnings.GetValueOrDefault(r.Id)
            });

            return Results.Ok(new { Total = total, Page = p, PageSize = ps, Items = items });
        })
        .WithName("SearchRoutes")
        .WithTags("Routes");

        // Alle Stile, die bei Routen tatsächlich vorkommen – für die Stil-Auswahl im Filter (#240).
        // Aus den Daten statt einer festen Liste, weil die Werte uneinheitlich sind
        // (Seed: "Vorstieg"/"Toprope", Admin-Formular: "Sport", "Trad", …).
        app.MapGet("/api/routes/styles", async (AppDbContext db) =>
        {
            var styles = await db.Routes
                .Where(r => r.Style != null && r.Style != "")
                .Select(r => r.Style!)
                .Distinct()
                .ToListAsync();

            // "Sport" und "sport" nur einmal; alphabetisch nach deutscher Sortierung
            var german = StringComparer.Create(new System.Globalization.CultureInfo("de-AT"), ignoreCase: true);
            var result = styles
                .Select(s => s.Trim())
                .Where(s => s.Length > 0)
                .GroupBy(s => s.ToLowerInvariant())
                .Select(g => g.First())
                .OrderBy(s => s, german)
                .ToList();
            return Results.Ok(result);
        })
        .WithName("GetRouteStyles")
        .WithTags("Routes");

        app.MapGet("/api/sectors/{id:int}/routes", async (int id, string? scale, AppDbContext db) =>
        {
            if (!await db.Sectors.AnyAsync(s => s.Id == id)) return Results.NotFound();

            var routes = await db.Routes
                .Where(r => r.SectorId == id)
                .OrderBy(r => r.Name)
                .ToListAsync();
            var warnings = await WarningSeveritiesAsync(db, routes.Select(r => r.Id).ToList());
            // Begehungen und „beliebt“ (#325) – eine Abfrage für den ganzen Sektor
            var ascents = await AscentStats.ForRoutesAsync(db, routes.Select(r => r.Id).ToList());
            var popular = AscentStats.TopRouteIds(ascents).ToHashSet();

            var result = routes.Select(r => new
            {
                r.Id, r.SectorId, r.Name,
                Grade       = GradeConversionService.Convert(r.Grade, scale ?? "french"),
                r.LengthMeters, r.Style, r.Description, r.CreatedAtUtc,
                // Für Symbole in der Liste (#317)
                HasTopoLine     = r.TopoLine != null,
                WarningSeverity = warnings.GetValueOrDefault(r.Id),
                AscentCount     = ascents.GetValueOrDefault(r.Id)?.Count ?? 0,
                LastAscentDate  = ascents.GetValueOrDefault(r.Id)?.LastDate,
                Popular         = popular.Contains(r.Id)
            });

            return Results.Ok(result);
        })
        .WithName("GetRoutesBySector")
        .WithTags("Routes");

        app.MapGet("/api/routes/{id:int}", async (int id, string? scale, AppDbContext db) =>
        {
            var route = await db.Routes
                .Include(r => r.Sector)
                .Include(r => r.TopoImage)
                .FirstOrDefaultAsync(r => r.Id == id);
            if (route is null) return Results.NotFound();
            var ascents = (await AscentStats.ForRoutesAsync(db, [route.Id])).GetValueOrDefault(route.Id);

            var result = new
            {
                route.Id, route.SectorId,
                SectorName  = route.Sector.Name,
                route.Name,
                Grade       = GradeConversionService.Convert(route.Grade, scale ?? "french"),
                route.LengthMeters, route.Style, route.Description, route.CreatedAtUtc,
                // Topo (#306): Wandfoto und Linie dieser Route – null, solange nichts eingezeichnet ist
                route.TopoImageId,
                TopoImageUrl = route.TopoImage?.ImageUrl,
                TopoLine     = TopoLine.Parse(route.TopoLine),
                // Begehungen (#325): nur Zahl und Datum, keine Namen
                AscentCount    = ascents?.Count ?? 0,
                LastAscentDate = ascents?.LastDate
            };
            return Results.Ok(result);
        })
        .WithName("GetRouteById")
        .WithTags("Routes");

        // Klassiker eines Gebiets (#325): die meistbegangenen Routen, mind. 3 Begehungen
        app.MapGet("/api/areas/{id:int}/classics", async (int id, string? scale, AppDbContext db) =>
        {
            if (!await db.Areas.AnyAsync(a => a.Id == id)) return Results.NotFound();

            var routeIds = await db.Routes.Where(r => r.Sector.AreaId == id).Select(r => r.Id).ToListAsync();
            var ascents = await AscentStats.ForRoutesAsync(db, routeIds);
            var top = AscentStats.TopRouteIds(ascents);
            var routes = await db.Routes.Where(r => top.Contains(r.Id))
                .Select(r => new { r.Id, r.Name, r.Grade, r.SectorId, SectorName = r.Sector.Name })
                .ToListAsync();

            var result = top.Select(rid => routes.First(r => r.Id == rid)).Select(r => new
            {
                r.Id, r.Name, r.SectorId, r.SectorName,
                Grade          = GradeConversionService.Convert(r.Grade, scale ?? "french"),
                AscentCount    = ascents[r.Id].Count,
                LastAscentDate = ascents[r.Id].LastDate
            });
            return Results.Ok(result);
        })
        .WithName("GetAreaClassics")
        .WithTags("Routes");

        app.MapPost("/api/sectors/{id:int}/routes", async (int id, RouteDto dto, AppDbContext db) =>
        {
            if (!await db.Sectors.AnyAsync(s => s.Id == id)) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(dto.Name))
                return Results.BadRequest(new { error = "Name ist erforderlich" });

            var route = new Route
            {
                SectorId     = id,
                Name         = dto.Name.Trim(),
                Grade        = string.IsNullOrWhiteSpace(dto.Grade)       ? null : dto.Grade.Trim().ToLower(),
                LengthMeters = dto.LengthMeters,
                Style        = string.IsNullOrWhiteSpace(dto.Style)       ? null : dto.Style.Trim(),
                Description  = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim()
            };
            db.Routes.Add(route);
            await db.SaveChangesAsync();
            return Results.Created($"/api/routes/{route.Id}", route);
        })
        .WithName("CreateRoute")
        .WithTags("Routes")
        .RequireAuthorization("Admin");

        app.MapPut("/api/routes/{id:int}", async (int id, RouteDto dto, AppDbContext db) =>
        {
            var route = await db.Routes.FindAsync(id);
            if (route is null) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(dto.Name))
                return Results.BadRequest(new { error = "Name ist erforderlich" });

            route.Name        = dto.Name.Trim();
            route.Grade       = string.IsNullOrWhiteSpace(dto.Grade)       ? null : dto.Grade.Trim().ToLower();
            route.LengthMeters = dto.LengthMeters;
            route.Style       = string.IsNullOrWhiteSpace(dto.Style)       ? null : dto.Style.Trim();
            route.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();

            await db.SaveChangesAsync();
            return Results.Ok(route);
        })
        .WithName("UpdateRoute")
        .WithTags("Routes")
        .RequireAuthorization("Admin");

        app.MapDelete("/api/routes/{id:int}", async (int id, AppDbContext db,
            UploadStorage storage, ILogger<Program> logger) =>
        {
            var route = await db.Routes.FindAsync(id);
            if (route is null) return Results.NotFound();

            // Fotos von Feedback/Reports an dieser Route – #238
            var photoUrls = await UploadStorage.PhotoUrlsAsync(db, c => c.RouteId == id, r => r.RouteId == id);

            db.Routes.Remove(route);
            await db.SaveChangesAsync();
            await storage.DeleteUnusedAsync(db, photoUrls, logger);
            return Results.NoContent();
        })
        .WithName("DeleteRoute")
        .WithTags("Routes")
        .RequireAuthorization("Admin");

        // Community-Grad: Durchschnitt der subjektiven Gradbewertungen aller User
        app.MapGet("/api/routes/{id:int}/community-grade", async (int id, string? scale, AppDbContext db) =>
        {
            if (!await db.Routes.AnyAsync(r => r.Id == id)) return Results.NotFound();

            var grades = await db.Progresses
                .Where(p => p.RouteId == id && p.SubjectiveGrade != null)
                .Select(p => p.SubjectiveGrade!)
                .ToListAsync();

            var targetScale = scale ?? "french";
            if (grades.Count == 0)
                return Results.Ok(new { CommunityGrade = (string?)null, VoteCount = 0, Distribution = Array.Empty<object>() });

            // Verteilung der Stimmen (#357): wie viele Stimmen auf welchen Grad fallen, leicht → schwer.
            // Gruppiert wird nach dem Grad in der Ziel-Skala (z. B. fallen 6a und 6a+ in UIAA evtl. zusammen).
            var distribution = grades
                .Where(GradeConversionService.IsValid)
                .GroupBy(g => GradeConversionService.Convert(g, targetScale) ?? g)
                .Select(g => new
                {
                    Grade = g.Key,
                    Rank  = g.Min(GradeConversionService.Rank),
                    Votes = g.Count()
                })
                .OrderBy(d => d.Rank)
                .ToList();

            return Results.Ok(new
            {
                CommunityGrade = GradeConversionService.Convert(GradeConversionService.AverageGrade(grades), targetScale),
                VoteCount      = grades.Count,
                Distribution   = distribution
            });
        })
        .WithName("GetCommunityGrade")
        .WithTags("Routes");
    }

    /// <summary>
    /// Prüft die Filter der Routensuche (#240). Gibt die Fehlermeldung zurück oder null,
    /// wenn alles passt.
    /// </summary>
    private static string? ValidateFilter(string? minGrade, string? maxGrade, int? minLength, int? maxLength)
    {
        if (minGrade is not null && !GradeConversionService.IsValid(minGrade))
            return $"Unbekannter Grad '{minGrade}' – erwartet wird ein französischer Grad, z. B. 6a+";
        if (maxGrade is not null && !GradeConversionService.IsValid(maxGrade))
            return $"Unbekannter Grad '{maxGrade}' – erwartet wird ein französischer Grad, z. B. 6a+";
        if (minGrade is not null && maxGrade is not null &&
            GradeConversionService.Rank(minGrade) > GradeConversionService.Rank(maxGrade))
            return "Der Grad 'von' darf nicht schwerer sein als 'bis'";
        if (minLength < 0 || maxLength < 0)
            return "Die Länge darf nicht negativ sein";
        if (minLength is not null && maxLength is not null && minLength > maxLength)
            return "Die Länge 'von' darf nicht größer sein als 'bis'";
        return null;
    }

    /// <summary>
    /// Höchster Schweregrad der freigegebenen Warnungen pro Route (#317) – für das ⚠ in Listen.
    /// Zählt nur Warnungen direkt an der Route; Gebiets- und Sektor-Warnungen stehen schon
    /// gut sichtbar beim Gebiet und auf der Routenseite und würden sonst jede Route markieren.
    /// </summary>
    /// <returns>RouteId → "High" / "Medium" / "Low"; Routen ohne Warnung fehlen.</returns>
    private static async Task<Dictionary<int, string>> WarningSeveritiesAsync(AppDbContext db, List<int> routeIds)
    {
        var reports = await db.Reports
            .Where(r => r.RouteId != null && routeIds.Contains(r.RouteId.Value) && r.Status == ReportConst.Approved)
            .Select(r => new { RouteId = r.RouteId!.Value, r.Severity })
            .ToListAsync();

        // Reihenfolge des Schweregrads: Low < Medium < High
        return reports
            .GroupBy(r => r.RouteId)
            .ToDictionary(g => g.Key, g => g.MaxBy(r => Array.IndexOf(ReportConst.Severities, r.Severity))!.Severity);
    }
}
