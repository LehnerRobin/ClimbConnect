using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>Endpoints für Klettergebiete (Areas).</summary>
public static class AreaEndpoints
{
    public static void MapAreaEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/areas", async (string? search, int? page, int? pageSize, string? sort, string? scale, AppDbContext db) =>
        {
            // "Heute" und "nächste 7 Tage" (ab morgen, #239) nach österreichischer Ortszeit,
            // als UTC-Zeiträume (Termine sind in UTC gespeichert). Die Woche schließt direkt an heute an.
            var (todayStartUtc, todayEndUtc) = AppTime.TodayInViennaUtc();
            var (_, weekEndUtc)              = AppTime.NextWeekInViennaUtc();

            var (p, ps) = Paging.Normalize(page, pageSize);

            var query = db.Areas.AsQueryable();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(a =>
                    a.Name.ToLower().Contains(term) ||
                    (a.Location != null && a.Location.ToLower().Contains(term)) ||
                    (a.Description != null && a.Description.ToLower().Contains(term)));
            }

            var total = await query.CountAsync();

            // Schwierigkeit pro Gebiet (#360): Ø-Rang aller Routen mit bekanntem Grad und
            // Anzahl Routen je Gradbereich. Eine Abfrage für alle Gebiete – nötig, um vor dem
            // Seitenumbruch nach Schwierigkeit sortieren zu können.
            var grades = await db.Routes
                .Where(r => r.Grade != null)
                .Select(r => new { r.Sector.AreaId, r.Grade })
                .ToListAsync();
            var difficulty = grades
                .Select(r => new { r.AreaId, r.Grade, Rank = GradeConversionService.Rank(r.Grade) })
                .Where(r => r.Rank >= 0)
                .GroupBy(r => r.AreaId)
                .ToDictionary(g => g.Key, g => new AreaDifficulty(
                    g.Average(r => r.Rank),
                    g.GroupBy(r => GradeConversionService.Normalize(r.Grade!)[..1])
                     .OrderBy(b => b.Key)
                     .Select(b => new GradeGroup(b.Key, b.Count()))
                     .ToList()));

            List<Area> areas;
            if (sort is "name")
            {
                areas = await query.OrderBy(a => a.Name).TakePage(p, ps).ToListAsync();
            }
            else
            {
                // Standard: leicht → schwer, mit sort=hard schwer → leicht; Gebiete ohne Routen am Ende
                var all = await query.ToListAsync();
                var hardFirst = sort is "hard";
                areas = all
                    .OrderBy(a => difficulty.ContainsKey(a.Id) ? 0 : 1)
                    .ThenBy(a => difficulty.TryGetValue(a.Id, out var d) ? (hardFirst ? -d.AverageRank : d.AverageRank) : 0)
                    .ThenBy(a => a.Name)
                    .Skip((p - 1) * ps).Take(ps)
                    .ToList();
            }
            var targetScale = scale ?? "french";
            var todayVienna = AppTime.TodayInVienna();

            // Eine Abfrage für heute bis Ende der Woche – nur Gebiet, Datum und Teilnehmerzahl,
            // nur für die Gebiete dieser Seite
            var areaIds = areas.Select(a => a.Id).ToList();
            var appointments = await db.Appointments
                .Where(a => areaIds.Contains(a.AreaId) && a.Date >= todayStartUtc && a.Date < weekEndUtc)
                .Select(a => new
                {
                    a.AreaId, a.Date,
                    People  = a.AppointmentUsers.Count,
                    // Noch nicht ausgecheckt (#242)
                    Present = a.AppointmentUsers.Count(au => au.CheckedOutAtUtc == null)
                })
                .ToListAsync();

            // Aktivität insgesamt (für „Beliebte Gebiete“ auf der Startseite): eingetragene
            // Begehungen + Teilnehmer vergangener Termine – je eine gruppierte Abfrage
            var ascents = await db.Progresses
                .Where(pr => areaIds.Contains(pr.Route.Sector.AreaId))
                .GroupBy(pr => pr.Route.Sector.AreaId)
                .Select(g => new { AreaId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.AreaId, x => x.Count);
            var pastVisitors = await db.Appointments
                .Where(ap => areaIds.Contains(ap.AreaId) && ap.Date < todayStartUtc)
                .GroupBy(ap => ap.AreaId)
                .Select(g => new { AreaId = g.Key, Count = g.Sum(ap => ap.AppointmentUsers.Count) })
                .ToDictionaryAsync(x => x.AreaId, x => x.Count);

            var today    = appointments.Where(ap => ap.Date < todayEndUtc).ToList();
            // Läuft gerade = heute schon gestartet (#242)
            var nowUtc   = DateTime.UtcNow;
            var running  = today.Where(ap => ap.Date <= nowUtc).ToList();
            var nextWeek = appointments.Where(ap => ap.Date >= todayEndUtc).ToList();

            var result = areas.Select(a => new
            {
                a.Id, a.Name, a.Location, a.Description, a.ImageUrl, a.Latitude, a.Longitude, a.CreatedAtUtc,
                TodayVisitors        = today.Where(ap => ap.AreaId == a.Id).Sum(ap => ap.People),
                TodayAppointments    = today.Count(ap => ap.AreaId == a.Id),
                // "Jetzt dort": Teilnehmer laufender Termine, die noch nicht ausgecheckt haben (#242)
                NowVisitors          = running.Where(ap => ap.AreaId == a.Id).Sum(ap => ap.Present),
                // Leute, die in den nächsten 7 Tagen (ab morgen) kommen wollen (#239)
                NextWeekVisitors     = nextWeek.Where(ap => ap.AreaId == a.Id).Sum(ap => ap.People),
                NextWeekAppointments = nextWeek.Count(ap => ap.AreaId == a.Id),
                // Ø-Schwierigkeit und Routen je Gradbereich (#360)
                AverageRank  = difficulty.TryGetValue(a.Id, out var d) ? Math.Round(d.AverageRank, 2) : (double?)null,
                AverageGrade = d is null ? null : GradeConversionService.Convert(
                    GradeConversionService.GetGrades()[(int)Math.Round(d.AverageRank)].French, targetScale),
                GradeGroups  = d?.Groups ?? [],
                AscentCount  = ascents.GetValueOrDefault(a.Id),
                PastVisitors = pastVisitors.GetValueOrDefault(a.Id),
                // Sperre (#350): IsClosed gilt für heute (österreichische Zeit)
                a.ClosureReason, a.ClosedFrom, a.ClosedUntil,
                IsClosed = a.IsClosedOn(todayVienna)
            });

            return Results.Ok(new { Total = total, Page = p, PageSize = ps, Items = result });
        })
        .WithName("GetAreas")
        .WithTags("Areas");

        // Wetter aller Gebiete für die Karte (#380): eine Anfrage statt einer pro Gebiet.
        // Nur Gebiete mit Koordinaten; fällt Open-Meteo für eines aus, fehlt nur dieses.
        // days = wie viele Tage ab heute (1–7, Standard 3).
        app.MapGet("/api/areas/weather", async (int? days, AppDbContext db, WeatherService weather, CancellationToken ct) =>
        {
            var take = Math.Clamp(days ?? 3, 1, 7);
            var areas = await db.Areas
                .Where(a => a.Latitude != null && a.Longitude != null)
                .Select(a => new { a.Id, Lat = a.Latitude!.Value, Lon = a.Longitude!.Value })
                .ToListAsync(ct);

            // Höchstens 4 gleichzeitige Anfragen an Open-Meteo – der Cache fängt die meisten ab
            using var gate = new SemaphoreSlim(4);
            var results = await Task.WhenAll(areas.Select(async a =>
            {
                await gate.WaitAsync(ct);
                try
                {
                    var forecast = await weather.GetAsync(a.Lat, a.Lon, ct);
                    return forecast is null ? null : new AreaWeatherSummary(a.Id, forecast.Days.Take(take).ToList());
                }
                finally { gate.Release(); }
            }));
            return Results.Ok(results.Where(r => r is not null));
        })
        .WithName("GetAllAreasWeather")
        .WithTags("Areas");

        // Wetter jetzt und für 7 Tage (#348). 204 = Gebiet hat keine Koordinaten,
        // 503 = Open-Meteo gerade nicht erreichbar (die Seite blendet den Bereich dann aus)
        app.MapGet("/api/areas/{id:int}/weather", async (int id, AppDbContext db, WeatherService weather, CancellationToken ct) =>
        {
            var area = await db.Areas.FindAsync([id], ct);
            if (area is null) return Results.NotFound();
            if (area.Latitude is not double lat || area.Longitude is not double lon) return Results.NoContent();

            var forecast = await weather.GetAsync(lat, lon, ct);
            return forecast is null
                ? Results.Problem("Wetter gerade nicht verfügbar", statusCode: StatusCodes.Status503ServiceUnavailable)
                : Results.Ok(forecast);
        })
        .WithName("GetAreaWeather")
        .WithTags("Areas");

        app.MapGet("/api/areas/{id:int}", async (int id, AppDbContext db) =>
        {
            var area = await db.Areas
                .Include(a => a.Sectors)
                .FirstOrDefaultAsync(a => a.Id == id);
            return area is null ? Results.NotFound() : Results.Ok(area);
        })
        .WithName("GetAreaById")
        .WithTags("Areas");

        app.MapPost("/api/areas", async (AreaDto dto, AppDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                return Results.BadRequest(new { error = "Name ist erforderlich" });
            if (ClosureError(dto) is string closureError)
                return Results.BadRequest(new { error = closureError });

            var area = new Area
            {
                Name        = dto.Name.Trim(),
                Location    = string.IsNullOrWhiteSpace(dto.Location)    ? null : dto.Location.Trim(),
                Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
                ImageUrl    = string.IsNullOrWhiteSpace(dto.ImageUrl)    ? null : dto.ImageUrl.Trim(),
                Latitude    = dto.Latitude,
                Longitude   = dto.Longitude
            };
            ApplyInfos(area, dto);
            db.Areas.Add(area);
            await db.SaveChangesAsync();
            return Results.Created($"/api/areas/{area.Id}", area);
        })
        .WithName("CreateArea")
        .WithTags("Areas")
        .RequireAuthorization("Admin");

        app.MapPut("/api/areas/{id:int}", async (int id, AreaDto dto, AppDbContext db,
            UploadStorage storage, ILogger<Program> logger) =>
        {
            var area = await db.Areas.FindAsync(id);
            if (area is null) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(dto.Name))
                return Results.BadRequest(new { error = "Name ist erforderlich" });
            if (ClosureError(dto) is string closureError)
                return Results.BadRequest(new { error = closureError });

            // Altes Titelbild merken – wird es ersetzt, kann die Datei weg (#238)
            var oldImageUrl = area.ImageUrl;

            area.Name        = dto.Name.Trim();
            area.Location    = string.IsNullOrWhiteSpace(dto.Location)    ? null : dto.Location.Trim();
            area.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
            area.ImageUrl    = string.IsNullOrWhiteSpace(dto.ImageUrl)    ? null : dto.ImageUrl.Trim();
            area.Latitude    = dto.Latitude;
            area.Longitude   = dto.Longitude;
            ApplyInfos(area, dto);

            await db.SaveChangesAsync();
            if (oldImageUrl != area.ImageUrl)
                await storage.DeleteUnusedAsync(db, [oldImageUrl], logger);
            return Results.Ok(area);
        })
        .WithName("UpdateArea")
        .WithTags("Areas")
        .RequireAuthorization("Admin");

        app.MapDelete("/api/areas/{id:int}", async (int id, AppDbContext db,
            UploadStorage storage, ILogger<Program> logger) =>
        {
            var area = await db.Areas.FindAsync(id);
            if (area is null) return Results.NotFound();

            // Titelbild und Fotos aller Feedback-Einträge/Reports im Gebiet (auch an dessen Routen) – #238
            var photoUrls = await UploadStorage.PhotoUrlsAsync(db,
                c => c.AreaId == id || (c.Route != null && c.Route.Sector.AreaId == id),
                r => r.AreaId == id || (r.Sector != null && r.Sector.AreaId == id)
                  || (r.Route != null && r.Route.Sector.AreaId == id));
            photoUrls.Add(area.ImageUrl);
            // Wandfotos aller Sektoren (#306)
            photoUrls.AddRange(await db.TopoImages.Where(t => t.Sector.AreaId == id).Select(t => t.ImageUrl).ToListAsync());

            // Favoriten ausdrücklich löschen statt auf Cascade zu vertrauen (#181)
            db.FavoriteAreas.RemoveRange(db.FavoriteAreas.Where(f => f.AreaId == id));
            db.Areas.Remove(area);
            await db.SaveChangesAsync();
            await storage.DeleteUnusedAsync(db, photoUrls, logger);
            return Results.NoContent();
        })
        .WithName("DeleteArea")
        .WithTags("Areas")
        .RequireAuthorization("Admin");

        // Gebietsübersicht für Admins (#463): alle Gebiete mit Sektor-/Routenanzahl und Hinweisen,
        // was noch fehlt – damit wir die Gebiete gezielt vervollständigen können. Ohne Paging,
        // weil es nur einige Dutzend Gebiete sind; gesucht und gefiltert wird im Frontend.
        app.MapGet("/api/admin/areas/overview", async (AppDbContext db) =>
        {
            var areas = await db.Areas
                .OrderBy(a => a.Name)
                .Select(a => new
                {
                    a.Id, a.Name, a.Location,
                    SectorCount = a.Sectors.Count,
                    RouteCount  = a.Sectors.SelectMany(s => s.Routes).Count(),
                    HasCoordinates = a.Latitude != null && a.Longitude != null,
                    HasApproach    = a.Approach != null && a.Approach != "",
                    HasDevelopedBy = a.DevelopedBy != null && a.DevelopedBy != "",
                    HasImage       = a.ImageUrl != null && a.ImageUrl != ""
                })
                .ToListAsync();

            return Results.Ok(areas.Select(a => new AreaOverviewItem(
                a.Id, a.Name, a.Location, a.SectorCount, a.RouteCount,
                MissingInfos(a.HasCoordinates, a.SectorCount > 0, a.HasApproach, a.HasDevelopedBy, a.HasImage))));
        })
        .WithName("GetAdminAreaOverview")
        .WithTags("Areas")
        .RequireAuthorization("Admin");
    }

    /// <summary>Übernimmt die Gebietsinfos (#349); leerer Text wird zu null.</summary>
    /// <summary>
    /// Kurzschlüssel der fehlenden Infos eines Gebiets, in fester Reihenfolge (wichtigstes zuerst):
    /// coordinates, sectors, approach, developedBy, image.
    /// </summary>
    public static List<string> MissingInfos(bool hasCoordinates, bool hasSectors, bool hasApproach, bool hasDevelopedBy, bool hasImage)
    {
        var missing = new List<string>();
        if (!hasCoordinates) missing.Add("coordinates");
        if (!hasSectors)     missing.Add("sectors");
        if (!hasApproach)    missing.Add("approach");
        if (!hasDevelopedBy) missing.Add("developedBy");
        if (!hasImage)       missing.Add("image");
        return missing;
    }

    private static void ApplyInfos(Area area, AreaDto dto)
    {
        static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
        area.Approach    = Clean(dto.Approach);
        area.Parking     = Clean(dto.Parking);
        area.Orientation = Clean(dto.Orientation);
        area.Rock        = Clean(dto.Rock);
        area.DevelopedBy = Clean(dto.DevelopedBy);
        // Sperre (#350): ohne Grund keine Daten speichern
        area.ClosureReason = Clean(dto.ClosureReason);
        area.ClosedFrom    = area.ClosureReason is null ? null : dto.ClosedFrom;
        area.ClosedUntil   = area.ClosureReason is null ? null : dto.ClosedUntil;
    }

    /// <summary>Prüft die Sperr-Angaben (#350); null = in Ordnung.</summary>
    private static string? ClosureError(AreaDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.ClosureReason) && (dto.ClosedFrom is not null || dto.ClosedUntil is not null))
            return "Für eine Sperre bitte einen Grund angeben";
        if (dto.ClosedFrom is DateOnly from && dto.ClosedUntil is DateOnly until && until < from)
            return "Das Ende der Sperre liegt vor dem Beginn";
        return null;
    }

    /// <summary>Ø-Rang der Routen eines Gebiets und Anzahl je Gradbereich (#360).</summary>
    private record AreaDifficulty(double AverageRank, List<GradeGroup> Groups);

    /// <summary>Gradbereich nach französischer Skala, z. B. "6" = alle 6a bis 6c+.</summary>
    private record GradeGroup(string Group, int Count);
}

/// <summary>Eine Zeile der Admin-Gebietsübersicht (#463).</summary>
public record AreaOverviewItem(int Id, string Name, string? Location, int SectorCount, int RouteCount, List<string> Missing);
