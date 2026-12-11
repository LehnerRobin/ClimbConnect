using ClimbConnect.API.Data;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Services;

/// <summary>Begehungen einer Route: Anzahl und Datum der letzten (#325).</summary>
/// <param name="Count">Anzahl geschaffter Begehungen.</param>
/// <param name="LastDate">Datum der letzten geschafften Begehung.</param>
public record RouteAscents(int Count, DateOnly LastDate);

/// <summary>
/// Begehungszahlen pro Route (#325, OpenSpec routen-begehungen) – nur Zahl und Datum, keine Namen.
/// Gezählt werden nur geschaffte Begehungen (Rotpunkt, Flash, Onsight), keine Projekte.
/// </summary>
public static class AscentStats
{
    /// <summary>Status, die als geschaffte Begehung zählen.</summary>
    public static readonly string[] SendStatuses = ["Rotpunkt", "Flash", "Onsight"];

    /// <summary>Höchstens so viele Routen sind „beliebt“ bzw. „Klassiker“.</summary>
    public const int MaxHighlighted = 3;

    /// <summary>Mindestanzahl Begehungen für „beliebt“ und „Klassiker“.</summary>
    public const int MinAscents = 3;

    /// <summary>
    /// Begehungen für die angegebenen Routen mit einer gruppierten Abfrage.
    /// Routen ohne Begehung fehlen im Ergebnis.
    /// </summary>
    /// <param name="db">Datenbank.</param>
    /// <param name="routeIds">Welche Routen.</param>
    public static async Task<Dictionary<int, RouteAscents>> ForRoutesAsync(AppDbContext db, IReadOnlyCollection<int> routeIds)
    {
        if (routeIds.Count == 0) return [];
        var rows = await db.Progresses
            .Where(p => routeIds.Contains(p.RouteId) && SendStatuses.Contains(p.Status))
            .GroupBy(p => p.RouteId)
            .Select(g => new { RouteId = g.Key, Count = g.Count(), LastDate = g.Max(p => p.Date) })
            .ToListAsync();
        return rows.ToDictionary(r => r.RouteId, r => new RouteAscents(r.Count, r.LastDate));
    }

    /// <summary>
    /// Die bis zu <see cref="MaxHighlighted"/> meistbegangenen Routen mit mindestens <see cref="MinAscents"/>
    /// Begehungen, absteigend; bei Gleichstand zuerst die mit der jüngeren letzten Begehung.
    /// </summary>
    /// <param name="ascents">Begehungen pro Route.</param>
    public static List<int> TopRouteIds(IReadOnlyDictionary<int, RouteAscents> ascents) =>
        ascents.Where(a => a.Value.Count >= MinAscents)
            .OrderByDescending(a => a.Value.Count)
            .ThenByDescending(a => a.Value.LastDate)
            .ThenBy(a => a.Key)
            .Take(MaxHighlighted)
            .Select(a => a.Key)
            .ToList();
}
