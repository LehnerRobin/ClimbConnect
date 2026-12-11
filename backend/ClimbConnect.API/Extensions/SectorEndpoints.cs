using ClimbConnect.API.Services;
using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>Endpoints für Sektoren innerhalb eines Klettergebiets.</summary>
public static class SectorEndpoints
{
    public static void MapSectorEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/areas/{id:int}/sectors", async (int id, AppDbContext db) =>
        {
            if (!await db.Areas.AnyAsync(a => a.Id == id)) return Results.NotFound();

            var sectors = await db.Sectors
                .Where(s => s.AreaId == id)
                // Von links nach rechts (#370); ohne gesetzte Position wie bisher nach Name
                .OrderBy(s => s.Position)
                .ThenBy(s => s.Name)
                .ToListAsync();

            return Results.Ok(sectors);
        })
        .WithName("GetSectorsByArea")
        .WithTags("Sectors");

        app.MapGet("/api/sectors/{id:int}", async (int id, AppDbContext db) =>
        {
            var sector = await db.Sectors
                .Include(s => s.Routes)
                .FirstOrDefaultAsync(s => s.Id == id);
            return sector is null ? Results.NotFound() : Results.Ok(sector);
        })
        .WithName("GetSectorById")
        .WithTags("Sectors");

        // Sonne oder Schatten (#323): wann scheint die Sonne auf die Wand? Für den gewünschten Tag
        // (Standard heute) und zum Vergleich für den längsten und kürzesten Tag des Jahres.
        app.MapGet("/api/sectors/{id:int}/sun", async (int id, DateOnly? date, AppDbContext db) =>
        {
            var sector = await db.Sectors
                .Where(s => s.Id == id)
                .Select(s => new { s.OrientationDegrees, s.Area.Latitude, s.Area.Longitude })
                .FirstOrDefaultAsync();
            if (sector is null) return Results.NotFound();

            var day = date ?? AppTime.TodayInVienna();
            if (sector.OrientationDegrees is not int orientation
                || sector.Latitude is not double lat || sector.Longitude is not double lon)
            {
                // Ohne Ausrichtung oder Koordinaten keine Berechnung
                return Results.Ok(new { date = day, available = false, today = Array.Empty<object>(),
                                        summer = Array.Empty<object>(), winter = Array.Empty<object>(), approximate = true });
            }

            object Format(DateOnly d) => SunExposure.Windows(d, lat, lon, orientation)
                .Select(w => new { from = w.From.ToString("HH:mm"), to = w.To.ToString("HH:mm") })
                .ToList();

            return Results.Ok(new
            {
                date        = day,
                available   = true,
                orientation,
                today       = Format(day),
                summer      = Format(new DateOnly(day.Year, 6, 21)),
                winter      = Format(new DateOnly(day.Year, 12, 21)),
                approximate = true
            });
        })
        .WithName("GetSectorSun")
        .WithTags("Sectors");

        app.MapPost("/api/areas/{id:int}/sectors", async (int id, SectorDto dto, AppDbContext db) =>
        {
            if (!await db.Areas.AnyAsync(a => a.Id == id)) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(dto.Name))
                return Results.BadRequest(new { error = "Name ist erforderlich" });

            var sector = new Sector
            {
                AreaId      = id,
                Name        = dto.Name.Trim(),
                Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
                OrientationDegrees = dto.OrientationDegrees
            };
            db.Sectors.Add(sector);
            await db.SaveChangesAsync();
            return Results.Created($"/api/sectors/{sector.Id}", sector);
        })
        .WithName("CreateSector")
        .WithTags("Sectors")
        .RequireAuthorization("Admin");

        app.MapPut("/api/sectors/{id:int}", async (int id, SectorDto dto, AppDbContext db) =>
        {
            var sector = await db.Sectors.FindAsync(id);
            if (sector is null) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(dto.Name))
                return Results.BadRequest(new { error = "Name ist erforderlich" });

            sector.Name        = dto.Name.Trim();
            sector.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
            sector.OrientationDegrees = dto.OrientationDegrees;

            await db.SaveChangesAsync();
            return Results.Ok(sector);
        })
        .WithName("UpdateSector")
        .WithTags("Sectors")
        .RequireAuthorization("Admin");

        // Gebiets-Explorer (#370): Fläche auf dem Gebietsfoto und Reihenfolge setzen
        app.MapPut("/api/sectors/{id:int}/overview", async (int id, SectorOverviewDto dto, AppDbContext db) =>
        {
            var sector = await db.Sectors.FindAsync(id);
            if (sector is null) return Results.NotFound();

            if (dto.Points is not null)
            {
                if (dto.Points.Length < 3)
                    return Results.BadRequest(new { error = "Eine Fläche braucht mindestens 3 Punkte." });
                if (TopoLine.Validate(dto.Points) is string error)
                    return Results.BadRequest(new { error });
            }

            sector.OverviewArea = dto.Points is null ? null : TopoLine.Serialize(dto.Points);
            if (dto.Position is int position) sector.Position = position;
            await db.SaveChangesAsync();
            return Results.Ok(sector);
        })
        .WithName("SetSectorOverview")
        .WithTags("Sectors")
        .RequireAuthorization("Admin");

        app.MapDelete("/api/sectors/{id:int}", async (int id, AppDbContext db,
            UploadStorage storage, ILogger<Program> logger) =>
        {
            var sector = await db.Sectors.FindAsync(id);
            if (sector is null) return Results.NotFound();

            // Fotos von Feedback/Reports an den Routen des Sektors – #238
            var photoUrls = await UploadStorage.PhotoUrlsAsync(db,
                c => c.Route != null && c.Route.SectorId == id,
                r => r.SectorId == id || (r.Route != null && r.Route.SectorId == id));
            // Wandfotos des Sektors (#306) – werden von der Datenbank mitgelöscht
            photoUrls.AddRange(await db.TopoImages.Where(t => t.SectorId == id).Select(t => t.ImageUrl).ToListAsync());

            db.Sectors.Remove(sector);
            await db.SaveChangesAsync();
            await storage.DeleteUnusedAsync(db, photoUrls, logger);
            return Results.NoContent();
        })
        .WithName("DeleteSector")
        .WithTags("Sectors")
        .RequireAuthorization("Admin");
    }
}
