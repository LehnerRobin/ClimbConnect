using ClimbConnect.API.Data;
using ClimbConnect.API.Dtos;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>
/// Endpoints für Topos (#306): Wandfotos pro Sektor und die Linien der Routen darauf.
/// Lesen darf jeder, Anlegen/Ändern/Löschen nur der Admin.
/// </summary>
public static class TopoEndpoints
{
    public static void MapTopoEndpoints(this IEndpointRouteBuilder app)
    {
        // Alle Wandfotos eines Sektors mit den Routen, die darauf eingezeichnet sind.
        // Grad und Community-Grad kommen gleich in der Skala des Users mit, damit das Frontend
        // nicht für jede Route einzeln nachfragen muss.
        app.MapGet("/api/sectors/{id:int}/topos", async (int id, string? scale, AppDbContext db) =>
        {
            if (!await db.Sectors.AnyAsync(s => s.Id == id)) return Results.NotFound();
            var targetScale = scale ?? "french";

            var topos = await db.TopoImages
                .Where(t => t.SectorId == id)
                .OrderBy(t => t.SortOrder).ThenBy(t => t.Id)
                .ToListAsync();

            var routes = await db.Routes
                .Where(r => r.SectorId == id && r.TopoImageId != null && r.TopoLine != null)
                .Select(r => new { r.Id, r.Name, r.Grade, r.TopoImageId, r.TopoLine })
                .ToListAsync();

            // Subjektive Bewertungen aller Routen des Sektors in einer Abfrage statt einer pro Route
            var votes = (await db.Progresses
                    .Where(p => p.Route.SectorId == id && p.SubjectiveGrade != null)
                    .Select(p => new { p.RouteId, p.SubjectiveGrade })
                    .ToListAsync())
                .GroupBy(v => v.RouteId)
                .ToDictionary(g => g.Key, g => GradeConversionService.AverageGrade(g.Select(v => v.SubjectiveGrade)));

            var result = topos.Select(t => new
            {
                t.Id, t.SectorId, t.ImageUrl, t.Title, t.SortOrder,
                // Nummern von links nach rechts nach dem Einstieg – wie in gedruckten Kletterführern
                Routes = routes
                    .Where(r => r.TopoImageId == t.Id)
                    .Select(r => new { Route = r, Points = TopoLine.Parse(r.TopoLine) })
                    .Where(x => x.Points is { Length: > 0 })
                    .OrderBy(x => x.Points![0][0]).ThenBy(x => x.Route.Id)
                    .Select((x, index) => new
                    {
                        RouteId        = x.Route.Id,
                        Number         = index + 1,
                        x.Route.Name,
                        Grade          = GradeConversionService.Convert(x.Route.Grade, targetScale),
                        CommunityGrade = GradeConversionService.Convert(votes.GetValueOrDefault(x.Route.Id), targetScale),
                        x.Points
                    })
                    .ToList()
            });

            return Results.Ok(result);
        })
        .WithName("GetSectorTopos")
        .WithTags("Topos");

        // Wandfoto anlegen – das Foto wurde vorher über /api/upload hochgeladen
        app.MapPost("/api/sectors/{id:int}/topos", async (int id, TopoImageCreateDto dto,
            AppDbContext db, UploadStorage storage) =>
        {
            if (!await db.Sectors.AnyAsync(s => s.Id == id)) return Results.NotFound();

            var imageUrl = dto.ImageUrl.Trim();
            if (!storage.IsOwnUpload(imageUrl))
                return Results.BadRequest(new { error = "Das Wandfoto muss vorher hochgeladen werden (/api/upload)." });

            // Neues Foto kommt ans Ende
            var lastOrder = await db.TopoImages
                .Where(t => t.SectorId == id)
                .MaxAsync(t => (int?)t.SortOrder) ?? -1;

            var topo = new TopoImage
            {
                SectorId  = id,
                ImageUrl  = imageUrl,
                Title     = string.IsNullOrWhiteSpace(dto.Title) ? null : dto.Title.Trim(),
                SortOrder = lastOrder + 1
            };
            db.TopoImages.Add(topo);
            await db.SaveChangesAsync();
            return Results.Created($"/api/topos/{topo.Id}", topo);
        })
        .WithName("CreateTopo")
        .WithTags("Topos")
        .RequireAuthorization("Admin");

        // Titel und Reihenfolge ändern (das Foto selbst wird nicht getauscht – sonst passen die Linien nicht mehr)
        app.MapPut("/api/topos/{id:int}", async (int id, TopoImageUpdateDto dto, AppDbContext db) =>
        {
            var topo = await db.TopoImages.FindAsync(id);
            if (topo is null) return Results.NotFound();

            topo.Title     = string.IsNullOrWhiteSpace(dto.Title) ? null : dto.Title.Trim();
            topo.SortOrder = dto.SortOrder;
            await db.SaveChangesAsync();
            return Results.Ok(topo);
        })
        .WithName("UpdateTopo")
        .WithTags("Topos")
        .RequireAuthorization("Admin");

        // Wandfoto löschen: Die Routen bleiben, verlieren aber ihre Linie; die Bilddatei wird gelöscht (#238)
        app.MapDelete("/api/topos/{id:int}", async (int id, AppDbContext db,
            UploadStorage storage, ILogger<Program> logger) =>
        {
            var topo = await db.TopoImages.FindAsync(id);
            if (topo is null) return Results.NotFound();

            var routes = await db.Routes.Where(r => r.TopoImageId == id).ToListAsync();
            foreach (var route in routes)
            {
                route.TopoImageId = null;
                route.TopoLine    = null;
            }

            db.TopoImages.Remove(topo);
            await db.SaveChangesAsync();
            await storage.DeleteUnusedAsync(db, [topo.ImageUrl], logger);
            return Results.NoContent();
        })
        .WithName("DeleteTopo")
        .WithTags("Topos")
        .RequireAuthorization("Admin");

        // Linie einer Route speichern (neu oder überschreiben)
        app.MapPut("/api/routes/{id:int}/topo-line", async (int id, TopoLineDto dto, AppDbContext db) =>
        {
            var route = await db.Routes.FindAsync(id);
            if (route is null) return Results.NotFound();

            var topo = await db.TopoImages.FindAsync(dto.TopoImageId);
            if (topo is null)
                return Results.BadRequest(new { error = "Dieses Wandfoto gibt es nicht." });
            if (topo.SectorId != route.SectorId)
                return Results.BadRequest(new { error = "Das Wandfoto gehört zu einem anderen Sektor als die Route." });

            var error = TopoLine.Validate(dto.Points);
            if (error is not null) return Results.BadRequest(new { error });

            route.TopoImageId = topo.Id;
            route.TopoLine    = TopoLine.Serialize(dto.Points);
            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                RouteId     = route.Id,
                route.TopoImageId,
                Points      = TopoLine.Parse(route.TopoLine)
            });
        })
        .WithName("SetRouteTopoLine")
        .WithTags("Topos")
        .RequireAuthorization("Admin");

        // Linie einer Route entfernen
        app.MapDelete("/api/routes/{id:int}/topo-line", async (int id, AppDbContext db) =>
        {
            var route = await db.Routes.FindAsync(id);
            if (route is null) return Results.NotFound();

            route.TopoImageId = null;
            route.TopoLine    = null;
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .WithName("DeleteRouteTopoLine")
        .WithTags("Topos")
        .RequireAuthorization("Admin");
    }
}
