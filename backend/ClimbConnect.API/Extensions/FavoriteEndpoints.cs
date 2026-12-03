using System.Security.Claims;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>
/// Lieblingsgebiete im Konto (#181) – damit sie auf jedem Gerät da sind.
/// Nur für angemeldete User; jeder sieht und ändert nur seine eigenen.
/// </summary>
public static class FavoriteEndpoints
{
    /// <summary>Registriert die Favoriten-Endpoints.</summary>
    public static void MapFavoriteEndpoints(this IEndpointRouteBuilder app)
    {
        // Ids der eigenen Lieblingsgebiete
        app.MapGet("/api/favorites/areas", async (ClaimsPrincipal user, AppDbContext db) =>
        {
            if (!int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)) return Results.Unauthorized();
            var ids = await db.FavoriteAreas
                .Where(f => f.UserId == userId)
                .OrderBy(f => f.AreaId)
                .Select(f => f.AreaId)
                .ToListAsync();
            return Results.Ok(ids);
        })
        .WithName("GetFavoriteAreas")
        .WithTags("Favorites")
        .RequireAuthorization("User");

        // Gebiet als Favorit merken – mehrfach aufrufen schadet nicht (idempotent)
        app.MapPut("/api/favorites/areas/{areaId:int}", async (int areaId, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (!int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)) return Results.Unauthorized();
            if (!await db.Areas.AnyAsync(a => a.Id == areaId)) return Results.NotFound();

            if (!await db.FavoriteAreas.AnyAsync(f => f.UserId == userId && f.AreaId == areaId))
            {
                db.FavoriteAreas.Add(new FavoriteArea { UserId = userId, AreaId = areaId });
                await db.SaveChangesAsync();
            }
            return Results.NoContent();
        })
        .WithName("AddFavoriteArea")
        .WithTags("Favorites")
        .RequireAuthorization("User");

        // Favorit entfernen – war es keiner, passiert nichts
        app.MapDelete("/api/favorites/areas/{areaId:int}", async (int areaId, ClaimsPrincipal user, AppDbContext db) =>
        {
            if (!int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)) return Results.Unauthorized();
            db.FavoriteAreas.RemoveRange(db.FavoriteAreas.Where(f => f.UserId == userId && f.AreaId == areaId));
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .WithName("RemoveFavoriteArea")
        .WithTags("Favorites")
        .RequireAuthorization("User");
    }
}
