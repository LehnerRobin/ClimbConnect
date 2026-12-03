using ClimbConnect.API.Data;
using ClimbConnect.API.Extensions;
using ClimbConnect.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ClimbConnect.API.Services;

/// <summary>
/// Räumt vergangene Termine auf (#242): Ein Termin läuft bis zum Ende seines Tages (Wiener Zeit)
/// und wird danach gelöscht – samt Teilnahmen und Pinnwand. Vorher bekommt jeder Teilnehmer
/// eine Kopie als „vergangene Session“ für sein Profil.
/// Läuft beim Start und danach alle 15 Minuten.
/// </summary>
public class AppointmentArchiveService(IServiceScopeFactory scopeFactory, ILogger<AppointmentArchiveService> logger)
    : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(15);

    /// <summary>Schleife bis zum Beenden der App; ein Fehler beendet sie nicht.</summary>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Kurz warten, damit beim Start zuerst die Migrationen laufen
        await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken).ContinueWith(_ => { });

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var archived = await ArchiveEndedAsync(db, DateTime.UtcNow);
                if (archived > 0)
                    logger.LogInformation("{Count} vergangene Termine als Sessions gespeichert und gelöscht.", archived);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Aufräumen vergangener Termine fehlgeschlagen.");
            }

            await Task.Delay(Interval, stoppingToken).ContinueWith(_ => { });
        }
    }

    /// <summary>
    /// Speichert für alle Termine vor dem heutigen Tag (Wiener Zeit) je Teilnehmer eine Session
    /// und löscht dann Termin, Teilnahmen und Pinnwand-Beiträge.
    /// </summary>
    /// <param name="nowUtc">"Jetzt" – in Tests frei wählbar.</param>
    /// <returns>Anzahl der gelöschten Termine.</returns>
    public static async Task<int> ArchiveEndedAsync(AppDbContext db, DateTime nowUtc)
    {
        var (todayStartUtc, _) = AppTime.ViennaDaysUtc(0, 1, nowUtc);

        var ended = await db.Appointments
            .Include(a => a.Area)
            .Include(a => a.AppointmentUsers).ThenInclude(au => au.User)
            .Where(a => a.Date < todayStartUtc)
            .ToListAsync();
        if (ended.Count == 0) return 0;

        foreach (var appointment in ended)
        {
            var participants = appointment.AppointmentUsers.OrderBy(au => au.JoinedAtUtc).ToList();
            var names        = string.Join(", ", participants.Select(au => au.User.Username));
            var avgGrade     = await AppointmentEndpoints.GroupAverageGradeAsync(db, participants.Select(au => au.UserId).ToList());

            // Teilnehmer und Ersteller (der normalerweise selbst Teilnehmer ist) – jeder genau einmal
            var userIds = participants.Select(au => au.UserId).Append(appointment.CreatedByUserId).Distinct();
            foreach (var userId in userIds)
            {
                db.ClimbingSessions.Add(new ClimbingSession
                {
                    UserId           = userId,
                    AppointmentId    = appointment.Id,
                    Title            = appointment.Title,
                    AreaId           = appointment.AreaId,
                    AreaName         = appointment.Area.Name,
                    Date             = appointment.Date,
                    MeetingPoint     = appointment.MeetingPoint,
                    Description      = appointment.Description,
                    ParticipantCount = participants.Count,
                    ParticipantNames = names,
                    AverageGrade     = avgGrade,
                    WasCreator       = userId == appointment.CreatedByUserId,
                    CheckedOut       = participants.Any(au => au.UserId == userId && au.CheckedOutAtUtc != null),
                    ArchivedAtUtc    = nowUtc
                });
            }
        }

        // Ausdrücklich löschen statt auf Cascade zu vertrauen – gilt so für jede Datenbank
        var ids = ended.Select(a => a.Id).ToList();
        db.PinnwandPosts.RemoveRange(db.PinnwandPosts.Where(p => ids.Contains(p.AppointmentId)));
        db.AppointmentUsers.RemoveRange(ended.SelectMany(a => a.AppointmentUsers));
        db.Appointments.RemoveRange(ended);
        await db.SaveChangesAsync();
        return ended.Count;
    }
}
