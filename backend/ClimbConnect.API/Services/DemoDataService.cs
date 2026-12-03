using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.EntityFrameworkCore;
using Route = ClimbConnect.API.Models.Route;

namespace ClimbConnect.API.Services;

/// <summary>
/// Was beim Entfernen der Beispieldaten gelöscht wird bzw. wurde (#315).
/// Begehungen, Termine, Feedback und Reports hängen an den gelöschten Einträgen und
/// verschwinden mit – deshalb zeigt die Vorschau sie vorher an.
/// </summary>
public record DemoDataSummary(
    int Areas, int Sectors, int Routes,
    int Progresses, int Appointments, int Feedback, int Reports,
    List<string> AreaNames,
    List<string> KeptAreaNames);

/// <summary>
/// Erkennt die erfundenen Beispiel-Gebiete aus <see cref="SeedData.BuildDemoData"/> in der
/// Datenbank und entfernt sie (#315). Erkannt wird über die genauen Namen von Gebiet, Sektor
/// und Route. Alles, was das Team selbst ergänzt hat (eigene Routen, Sektoren oder Wandfotos),
/// bleibt stehen – samt dem Sektor bzw. Gebiet, in dem es liegt.
/// </summary>
public class DemoDataService(AppDbContext db, UploadStorage storage, ILogger<DemoDataService> logger)
{
    /// <summary>Plan: welche Routen, Sektoren und Gebiete gelöscht werden.</summary>
    private sealed record Plan(List<Area> Areas, List<Sector> Sectors, List<Route> Routes, List<string> KeptAreas);

    /// <summary>Zeigt, was gelöscht würde, ohne etwas zu ändern.</summary>
    public async Task<DemoDataSummary> PreviewAsync()
    {
        var plan = await BuildPlanAsync();
        return await SummarizeAsync(plan);
    }

    /// <summary>
    /// Löscht die Beispieldaten. Ganze Gebiete bzw. Sektoren werden nur gelöscht, wenn nichts
    /// Eigenes darin liegt; sonst nur die erfundenen Routen. Fotos von Feedback und Reports
    /// werden mit entfernt (#238).
    /// </summary>
    /// <returns>Was gelöscht wurde.</returns>
    public async Task<DemoDataSummary> RemoveAsync()
    {
        var plan    = await BuildPlanAsync();
        var summary = await SummarizeAsync(plan);

        var areaIds   = plan.Areas.Select(a => a.Id).ToList();
        var sectorIds = plan.Sectors.Select(s => s.Id).ToList();
        var routeIds  = plan.Routes.Select(r => r.Id).ToList();
        var photoUrls = await UploadStorage.PhotoUrlsAsync(db,
            f => (f.AreaId != null && areaIds.Contains(f.AreaId.Value)) || (f.RouteId != null && routeIds.Contains(f.RouteId.Value)),
            r => (r.AreaId != null && areaIds.Contains(r.AreaId.Value))
              || (r.SectorId != null && sectorIds.Contains(r.SectorId.Value))
              || (r.RouteId != null && routeIds.Contains(r.RouteId.Value)));

        // Von oben nach unten löschen: Gebiet nimmt Sektoren und Routen mit (Kaskade)
        db.FavoriteAreas.RemoveRange(db.FavoriteAreas.Where(f => areaIds.Contains(f.AreaId)));
        db.Areas.RemoveRange(plan.Areas);
        db.Sectors.RemoveRange(plan.Sectors.Where(s => !areaIds.Contains(s.AreaId)));
        db.Routes.RemoveRange(plan.Routes.Where(r => !sectorIds.Contains(r.SectorId)));
        await db.SaveChangesAsync();
        await storage.DeleteUnusedAsync(db, photoUrls, logger);

        logger.LogInformation("Beispieldaten entfernt: {Areas} Gebiete, {Sectors} Sektoren, {Routes} Routen",
            summary.Areas, summary.Sectors, summary.Routes);
        return summary;
    }

    /// <summary>Vergleicht die Datenbank mit den Beispieldaten und plant das Löschen.</summary>
    private async Task<Plan> BuildPlanAsync()
    {
        var (demoSectors, demoRoutes) = SeedData.BuildDemoData();
        var routeKeys  = demoRoutes.Select(r => Key(r.Sector.Area.Name, r.Sector.Name, r.Name)).ToHashSet();
        var sectorKeys = demoSectors.Select(s => Key(s.Area.Name, s.Name)).ToHashSet();
        var areaNames  = demoSectors.Select(s => s.Area.Name).Distinct().ToList();

        var areas = await db.Areas
            .Where(a => areaNames.Contains(a.Name))
            .Include(a => a.Sectors).ThenInclude(s => s.Routes)
            .Include(a => a.Sectors).ThenInclude(s => s.TopoImages)
            .ToListAsync();

        var plan = new Plan([], [], [], []);
        foreach (var area in areas)
        {
            var areaFullyDemo = true;
            foreach (var sector in area.Sectors)
            {
                if (!sectorKeys.Contains(Key(area.Name, sector.Name)))
                {
                    areaFullyDemo = false;        // eigener Sektor → Gebiet bleibt
                    continue;
                }

                var demo = sector.Routes.Where(r => routeKeys.Contains(Key(area.Name, sector.Name, r.Name))).ToList();
                plan.Routes.AddRange(demo);

                // Sektor nur löschen, wenn nur erfundene Routen und keine Wandfotos drin sind
                if (demo.Count == sector.Routes.Count && sector.TopoImages.Count == 0)
                    plan.Sectors.Add(sector);
                else
                    areaFullyDemo = false;
            }

            if (areaFullyDemo) plan.Areas.Add(area);
            else plan.KeptAreas.Add(area.Name);
        }
        return plan;
    }

    /// <summary>Zählt, was am Plan hängt (Begehungen, Termine, Feedback, Reports).</summary>
    private async Task<DemoDataSummary> SummarizeAsync(Plan plan)
    {
        var areaIds   = plan.Areas.Select(a => a.Id).ToList();
        var sectorIds = plan.Sectors.Select(s => s.Id).ToList();
        var routeIds  = plan.Routes.Select(r => r.Id).ToList();

        return new DemoDataSummary(
            Areas:        plan.Areas.Count,
            Sectors:      plan.Sectors.Count,
            Routes:       plan.Routes.Count,
            Progresses:   await db.Progresses.CountAsync(p => routeIds.Contains(p.RouteId)),
            Appointments: await db.Appointments.CountAsync(a => areaIds.Contains(a.AreaId)),
            Feedback:     await db.Feedback.CountAsync(f => (f.AreaId != null && areaIds.Contains(f.AreaId.Value))
                                                      || (f.RouteId != null && routeIds.Contains(f.RouteId.Value))),
            Reports:      await db.Reports.CountAsync(r => (r.AreaId != null && areaIds.Contains(r.AreaId.Value))
                                                      || (r.SectorId != null && sectorIds.Contains(r.SectorId.Value))
                                                      || (r.RouteId != null && routeIds.Contains(r.RouteId.Value))),
            AreaNames:    plan.Areas.Select(a => a.Name).ToList(),
            KeptAreaNames: plan.KeptAreas);
    }

    /// <summary>Vergleichsschlüssel aus Namen – ohne Groß-/Kleinschreibung und Leerzeichen am Rand.</summary>
    private static string Key(params string[] names) =>
        string.Join("|", names.Select(n => n.Trim().ToLowerInvariant()));
}
