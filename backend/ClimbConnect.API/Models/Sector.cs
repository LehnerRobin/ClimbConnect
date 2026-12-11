namespace ClimbConnect.API.Models;

/// <summary>
/// Repräsentiert einen Sektor innerhalb eines Klettergebiets (Area → Sector → Route).
/// </summary>
public class Sector
{
    public int Id { get; set; }

    /// <summary>Fremdschlüssel zum übergeordneten Gebiet.</summary>
    public int AreaId { get; set; }

    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Ausrichtung der Wand in Grad (#323): wohin die Wand schaut, 0 = Nord, 90 = Ost, 180 = Süd,
    /// 270 = West. Null = unbekannt, dann gibt es keine Sonnenzeiten.
    /// </summary>
    public int? OrientationDegrees { get; set; }

    // ── Gebiets-Explorer (#370) ────────────────────────────────────────

    /// <summary>Reihenfolge von links nach rechts (kleinste Zahl zuerst); bei Gleichstand nach Name.</summary>
    public int Position { get; set; }

    /// <summary>
    /// Fläche des Sektors auf dem Gebietsfoto als JSON-Polygon, z. B. "[[0.1,0.2],[0.4,0.2],[0.4,0.9]]",
    /// Punkte relativ zur Bildgröße (0–1). Null = keine Fläche eingezeichnet, dann teilt das
    /// Frontend das Foto selbst von links nach rechts auf.
    /// </summary>
    [System.Text.Json.Serialization.JsonIgnore] public string? OverviewArea { get; set; }

    /// <summary>Die Fläche als Punkte fürs JSON (nicht in der Datenbank).</summary>
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public double[][]? Overview => ClimbConnect.API.Services.TopoLine.Parse(OverviewArea);

    // Navigation
    public Area Area { get; set; } = null!;
    public ICollection<Route> Routes { get; set; } = [];
    /// <summary>Wandfotos (#306) – nicht im JSON, dafür gibt es GET /api/sectors/{id}/topos.</summary>
    [System.Text.Json.Serialization.JsonIgnore] public ICollection<TopoImage> TopoImages { get; set; } = [];

    /// <summary>Safety-Reports zum ganzen Sektor (#224).</summary>
    [System.Text.Json.Serialization.JsonIgnore] public ICollection<Report> Reports { get; set; } = [];
}
