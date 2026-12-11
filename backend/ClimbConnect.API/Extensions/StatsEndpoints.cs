using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Extensions;

/// <summary>
/// Admin-Kennzahlen (#327, OpenSpec admin-dashboard): zusammengefasste Nutzungszahlen
/// für den Reiter „Übersicht“ – nur Summen, keine personenbezogenen Daten.
/// </summary>
public static class StatsEndpoints
{
    /// <summary>Anzahl Monate in den Monatsreihen (inkl. laufendem Monat).</summary>
    public const int Months = 12;

    /// <summary>Gesamtzahlen der App.</summary>
    public record StatsTotals(int Users, int Areas, int Sectors, int Routes, int Ascents);

    /// <summary>Ein Monat der Entwicklung; Month im Format „yyyy-MM“ (Wiener Zeit).</summary>
    public record StatsMonth(string Month, int NewUsers, int Ascents, int Sessions, int Participants);

    /// <summary>Eintrag einer Top-Liste: Route bzw. Gebiet mit Anzahl Begehungen.</summary>
    public record StatsTopItem(int Id, string Name, string? AreaName, int Count);

    /// <summary>Was auf uns Admins wartet.</summary>
    public record StatsOpenWork(int PendingReports, int OpenModerationCases, int UnreadFeedback);

    /// <summary>Fortschritt beim Einzeichnen der Topo-Linien.</summary>
    public record StatsTopos(int RoutesWithLine, int RoutesTotal, int TopoImages);

    /// <summary>Gesamte Antwort von GET /api/admin/stats.</summary>
    public record AdminStats(StatsTotals Totals, List<StatsMonth> Monthly, List<StatsTopItem> TopRoutes,
        List<StatsTopItem> TopAreas, StatsOpenWork OpenWork, StatsTopos Topos);

    /// <summary>Registriert GET /api/admin/stats (nur Admin).</summary>
    public static void MapStatsEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/admin/stats", async (AppDbContext db) => Results.Ok(await BuildAsync(db, DateTime.UtcNow)))
            .WithName("GetAdminStats")
            .WithTags("Admin")
            .RequireAuthorization("Admin");
    }

    /// <summary>
    /// Die letzten <see cref="Months"/> Monatsschlüssel („yyyy-MM“, ältester zuerst) in Wiener Zeit.
    /// </summary>
    /// <param name="nowUtc">Jetzt in UTC – als Parameter, damit testbar.</param>
    public static List<string> MonthKeys(DateTime nowUtc)
    {
        var today = AppTime.TodayInVienna(nowUtc);
        var first = new DateOnly(today.Year, today.Month, 1).AddMonths(-(Months - 1));
        return Enumerable.Range(0, Months).Select(i => first.AddMonths(i).ToString("yyyy-MM")).ToList();
    }

    /// <summary>Monatsschlüssel eines UTC-Zeitpunkts in Wiener Zeit.</summary>
    public static string MonthKey(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), AppTime.Vienna).ToString("yyyy-MM");

    /// <summary>
    /// Zählt Werte pro Monat und füllt fehlende Monate mit 0 auf (Reihenfolge wie <paramref name="keys"/>).
    /// Werte außerhalb des Zeitraums werden ignoriert.
    /// </summary>
    public static List<int> CountPerMonth(IEnumerable<(string Month, int Value)> values, List<string> keys)
    {
        var sums = values.GroupBy(v => v.Month).ToDictionary(g => g.Key, g => g.Sum(v => v.Value));
        return keys.Select(k => sums.GetValueOrDefault(k)).ToList();
    }

    /// <summary>Stellt alle Kennzahlen zusammen.</summary>
    /// <param name="db">Datenbank (nur lesend).</param>
    /// <param name="nowUtc">Jetzt in UTC.</param>
    public static async Task<AdminStats> BuildAsync(AppDbContext db, DateTime nowUtc)
    {
        var keys = MonthKeys(nowUtc);
        var firstDay = DateOnly.ParseExact(keys[0] + "-01", "yyyy-MM-dd");
        // Einen Tag Puffer für die Zeitzone; was nicht in einen der Monate fällt, ignoriert CountPerMonth
        var sinceUtc = firstDay.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc).AddDays(-1);

        var totals = new StatsTotals(
            await db.Users.CountAsync(),
            await db.Areas.CountAsync(),
            await db.Sectors.CountAsync(),
            await db.Routes.CountAsync(),
            await db.Progresses.CountAsync());

        // Monatsreihen: nur Zeitstempel laden, gruppiert wird in C# (Zeitzone, siehe design.md)
        var userDates = await db.Users.Where(u => u.CreatedAtUtc >= sinceUtc).Select(u => u.CreatedAtUtc).ToListAsync();
        var ascentDates = await db.Progresses.Where(p => p.Date >= firstDay).Select(p => p.Date).ToListAsync();

        // Sessions: laufende Termine + vergangene (eine Kopie je Teilnehmer → je Termin einmal zählen)
        var running = await db.Appointments.Where(a => a.Date >= sinceUtc)
            .Select(a => new { a.Date, Participants = a.AppointmentUsers.Count }).ToListAsync();
        var archived = (await db.ClimbingSessions.Where(s => s.Date >= sinceUtc)
                .Select(s => new { s.AppointmentId, s.Date, s.ParticipantCount }).ToListAsync())
            .GroupBy(s => s.AppointmentId)
            .Select(g => new { g.First().Date, Participants = g.Max(s => s.ParticipantCount) });
        var sessions = running.Concat(archived).ToList();

        var newUsers = CountPerMonth(userDates.Select(d => (MonthKey(d), 1)), keys);
        var ascents = CountPerMonth(ascentDates.Select(d => (d.ToString("yyyy-MM"), 1)), keys);
        var sessionCounts = CountPerMonth(sessions.Select(s => (MonthKey(s.Date), 1)), keys);
        var participants = CountPerMonth(sessions.Select(s => (MonthKey(s.Date), s.Participants)), keys);
        var monthly = keys.Select((k, i) => new StatsMonth(k, newUsers[i], ascents[i], sessionCounts[i], participants[i])).ToList();

        var topRoutes = await db.Progresses
            .GroupBy(p => new { p.RouteId, p.Route.Name, AreaName = p.Route.Sector.Area.Name })
            .Select(g => new { g.Key.RouteId, g.Key.Name, g.Key.AreaName, Count = g.Count() })
            .OrderByDescending(x => x.Count).ThenBy(x => x.Name).Take(5).ToListAsync();
        var topAreas = await db.Progresses
            .GroupBy(p => new { p.Route.Sector.AreaId, p.Route.Sector.Area.Name })
            .Select(g => new { g.Key.AreaId, g.Key.Name, Count = g.Count() })
            .OrderByDescending(x => x.Count).ThenBy(x => x.Name).Take(5).ToListAsync();

        var openWork = new StatsOpenWork(
            await db.Reports.CountAsync(r => r.Status == ReportConst.Pending),
            await db.ModerationCases.CountAsync(),
            await db.Feedback.CountAsync(f => !f.IsRead));

        var topos = new StatsTopos(
            await db.Routes.CountAsync(r => r.TopoImageId != null && r.TopoLine != null && r.TopoLine != ""),
            totals.Routes,
            await db.TopoImages.CountAsync());

        return new AdminStats(totals, monthly,
            topRoutes.Select(r => new StatsTopItem(r.RouteId, r.Name, r.AreaName, r.Count)).ToList(),
            topAreas.Select(a => new StatsTopItem(a.AreaId, a.Name, null, a.Count)).ToList(),
            openWork, topos);
    }
}
