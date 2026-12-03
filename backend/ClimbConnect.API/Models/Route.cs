using System.Text.Json.Serialization;

namespace ClimbConnect.API.Models;

/// <summary>
/// Repräsentiert eine Kletterroute innerhalb eines Sektors (Area → Sector → Route).
/// Der Grad wird intern immer in der französischen Skala gespeichert.
/// </summary>
public class Route
{
    public int Id { get; set; }

    /// <summary>Fremdschlüssel zum übergeordneten Sektor.</summary>
    public int SectorId { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Grad in der französischen Skala, z.B. "6b", "7a+".</summary>
    public string? Grade { get; set; }

    public int? LengthMeters { get; set; }

    /// <summary>Klettersti, z.B. "Sport", "Trad".</summary>
    public string? Style { get; set; }

    public string? Description { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Wandfoto, auf dem die Linie der Route eingezeichnet ist (#306) – null ohne Linie.</summary>
    public int? TopoImageId { get; set; }

    /// <summary>
    /// Linie der Route auf dem Wandfoto als JSON, z. B. "[[0.42,0.95],[0.40,0.12]]".
    /// Punkte relativ zur Bildgröße (0–1), erster Punkt = Einstieg, letzter = Umlenker.
    /// Nicht direkt im JSON – die Endpoints liefern die Punkte als Liste (siehe TopoLine).
    /// </summary>
    [JsonIgnore] public string? TopoLine { get; set; }

    // Navigation
    public Sector Sector { get; set; } = null!;
    [JsonIgnore] public TopoImage? TopoImage { get; set; }
    public ICollection<Progress> Progresses { get; set; } = [];
    public ICollection<Feedback> Feedback { get; set; } = [];
    public ICollection<Report> Reports { get; set; } = [];
}
