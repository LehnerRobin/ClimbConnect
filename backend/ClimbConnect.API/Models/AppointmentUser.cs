namespace ClimbConnect.API.Models;

public class AppointmentUser
{
    public int AppointmentId { get; set; }
    public int UserId { get; set; }
    public string? Comment { get; set; }
    public DateTime JoinedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Wann der Teilnehmer ausgecheckt hat (#242) – null = noch da bzw. noch nicht gegangen.</summary>
    public DateTime? CheckedOutAtUtc { get; set; }

    public Appointment Appointment { get; set; } = null!;
    public User User { get; set; } = null!;
}
