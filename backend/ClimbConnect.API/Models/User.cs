using System.Text.Json.Serialization;

namespace ClimbConnect.API.Models;

public class User
{
    public int Id { get; set; }
    // E-Mail und Passwort-Hash dürfen nie mitgeschickt werden, falls ein User
    // als Teil einer anderen Entity serialisiert wird (z.B. Autor eines Kommentars).
    [JsonIgnore]
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    [JsonIgnore]
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "user";    // "user" | "admin"
    public string? Bio { get; set; }
    public string? PreferredGradeScale { get; set; }  // "french" | "uiaa" | "american"
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// E-Mail-Adresse bestätigt (#243)? Neue Konten starten mit false, bis der Link geklickt wurde.
    /// Standard true – gilt für Seed-/Demo-Konten und alle Konten von vor der Einführung.
    /// </summary>
    public bool EmailConfirmed { get; set; } = true;

    /// <summary>SHA-256 des Bestätigungs-Tokens – der Token selbst steht nur in der E-Mail.</summary>
    [JsonIgnore]
    public string? EmailConfirmationTokenHash { get; set; }

    /// <summary>Bis wann der Bestätigungs-Link gilt (UTC).</summary>
    [JsonIgnore]
    public DateTime? EmailConfirmationExpiresUtc { get; set; }

    /// <summary>SHA-256 des Tokens aus dem Link „Passwort vergessen“ (#435) – der Token steht nur in der E-Mail.</summary>
    [JsonIgnore]
    public string? PasswordResetTokenHash { get; set; }

    /// <summary>Bis wann der Rücksetz-Link gilt (UTC).</summary>
    [JsonIgnore]
    public DateTime? PasswordResetExpiresUtc { get; set; }

    /// <summary>
    /// Wann das Passwort zuletzt zurückgesetzt wurde (UTC, auf Sekunden gekürzt). Anmeldungen (JWT),
    /// die davor ausgestellt wurden, lehnt <see cref="Services.CurrentRoleCheck"/> ab.
    /// </summary>
    [JsonIgnore]
    public DateTime? PasswordChangedUtc { get; set; }

    public ICollection<Progress> Progresses { get; set; } = [];
    public ICollection<Appointment> CreatedAppointments { get; set; } = [];
    public ICollection<AppointmentUser> AppointmentUsers { get; set; } = [];
    public ICollection<Feedback> Feedback { get; set; } = [];
    public ICollection<Report> Reports { get; set; } = [];
}
