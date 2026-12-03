using System.Text.Json.Serialization;

namespace ClimbConnect.API.Models;

/// <summary>
/// Sicherheitsmeldung zu einem Gebiet, einem Sektor oder einer Route (#224).
/// Neue Meldungen sind nicht öffentlich: Das Team prüft sie, kann Text, Schweregrad und
/// Zuordnung anpassen und gibt sie dann frei (oder lehnt sie ab). Erst freigegebene
/// Meldungen erscheinen als Warnung.
/// </summary>
public class Report
{
    public int Id { get; set; }

    /// <summary>
    /// Wer gemeldet hat. Null, wenn das Konto gelöscht wurde: freigegebene Warnungen bleiben
    /// dann ohne Bezug zur Person stehen (#316).
    /// </summary>
    public int? UserId { get; set; }

    // Genau eines der drei Ziele ist gesetzt
    public int? AreaId { get; set; }
    public int? SectorId { get; set; }
    public int? RouteId { get; set; }

    public string Text { get; set; } = string.Empty;
    public string? PhotoUrl { get; set; }

    /// <summary>Schweregrad: "Low", "Medium" oder "High".</summary>
    public string Severity { get; set; } = ReportConst.Low;

    /// <summary>Ablauf: "Pending" → "Approved" oder "Rejected"; freigegebene später "Resolved".</summary>
    public string Status { get; set; } = ReportConst.Pending;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Wann der Admin die Meldung freigegeben oder abgelehnt hat.</summary>
    public DateTime? ReviewedAtUtc { get; set; }

    /// <summary>Wann der Admin das Problem als behoben geschlossen hat.</summary>
    public DateTime? ResolvedAtUtc { get; set; }

    /// <summary>Notiz des Admins beim Beheben, z. B. "Haken getauscht am 12.10.".</summary>
    public string? ResolutionNote { get; set; }

    // Navigation
    [JsonIgnore] public User? User { get; set; }
    [JsonIgnore] public Area? Area { get; set; }
    [JsonIgnore] public Sector? Sector { get; set; }
    [JsonIgnore] public Route? Route { get; set; }
}

/// <summary>Erlaubte Werte für Status und Schweregrad eines Reports.</summary>
public static class ReportConst
{
    public const string Pending  = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
    public const string Resolved = "Resolved";

    public const string Low    = "Low";
    public const string Medium = "Medium";
    public const string High   = "High";

    public static readonly string[] Statuses   = [Pending, Approved, Rejected, Resolved];
    public static readonly string[] Severities = [Low, Medium, High];
}
