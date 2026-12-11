namespace ClimbConnect.API.Models;

/// <summary>
/// Repräsentiert ein Klettergebiet in OÖ (oberste Ebene: Area → Sector → Route).
/// </summary>
public class Area
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;

    /// <summary>Ort des Gebiets, z.B. "Hinterstoder", "Bad Ischl".</summary>
    public string? Location { get; set; }

    public string? Description { get; set; }

    /// <summary>URL zu einem Bild des Gebiets (z.B. /uploads/abc123.jpg).</summary>
    public string? ImageUrl { get; set; }

    /// <summary>Breitengrad des Gebiets für die Kartenanzeige (z.B. 47.9022).</summary>
    public double? Latitude { get; set; }

    /// <summary>Längengrad des Gebiets für die Kartenanzeige (z.B. 14.1272).</summary>
    public double? Longitude { get; set; }

    // ── Gebietsinfos (#349), alle optional ──────────────────────────────

    /// <summary>Zustieg, z. B. "15 min vom Parkplatz, leicht ansteigend".</summary>
    public string? Approach { get; set; }

    /// <summary>Parken, z. B. "Wanderparkplatz an der Straße, kostenlos".</summary>
    public string? Parking { get; set; }

    /// <summary>Ausrichtung mit Sonne/Schatten, z. B. "Süd – Sonne ab Mittag".</summary>
    public string? Orientation { get; set; }

    /// <summary>Fels, z. B. "Kalk, griffig".</summary>
    public string? Rock { get; set; }

    /// <summary>
    /// Wer das Gebiet erschlossen hat bzw. betreut (#318), z. B. "Alpenverein Linz, Sanierung 2019".
    /// Bewusst keine Kletterführer als Quelle – nur die Erschließer werden genannt.
    /// </summary>
    public string? DevelopedBy { get; set; }

    // ── Sperre (#350), z. B. Vogelschutz oder Jagd ──────────────────────

    /// <summary>Grund der Sperre, z. B. "Vogelschutz (Felsenschwalben)". Ohne Grund keine Sperre.</summary>
    public string? ClosureReason { get; set; }

    /// <summary>Gesperrt ab (inklusive); null = ab sofort.</summary>
    public DateOnly? ClosedFrom { get; set; }

    /// <summary>Gesperrt bis (inklusive); null = bis auf Weiteres. Danach gilt die Sperre automatisch nicht mehr.</summary>
    public DateOnly? ClosedUntil { get; set; }

    /// <summary>Ist das Gebiet am angegebenen Tag (österreichische Zeit) gesperrt?</summary>
    public bool IsClosedOn(DateOnly day) =>
        !string.IsNullOrWhiteSpace(ClosureReason)
        && (ClosedFrom is null || day >= ClosedFrom)
        && (ClosedUntil is null || day <= ClosedUntil);

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<Sector> Sectors { get; set; } = [];
    public ICollection<Appointment> Appointments { get; set; } = [];
    public ICollection<Feedback> Feedback { get; set; } = [];
    public ICollection<Report> Reports { get; set; } = [];
}
