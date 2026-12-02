using System.Text.Json.Serialization;

namespace ClimbConnect.API.Models;

/// <summary>
/// Wandfoto eines Sektors (#306). Auf ihm werden die Routenlinien eingezeichnet (Topo).
/// Ein Sektor kann mehrere Wandfotos haben, z. B. wenn die Wand nicht auf ein Bild passt.
/// </summary>
public class TopoImage
{
    public int Id { get; set; }

    /// <summary>Fremdschlüssel zum Sektor, zu dem die Wand gehört.</summary>
    public int SectorId { get; set; }

    /// <summary>Link auf das hochgeladene Foto, immer "/uploads/{dateiname}".</summary>
    public string ImageUrl { get; set; } = string.Empty;

    /// <summary>Optionaler Titel, z. B. "linker Teil".</summary>
    public string? Title { get; set; }

    /// <summary>Reihenfolge innerhalb des Sektors (kleinste Zahl zuerst).</summary>
    public int SortOrder { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation – nicht im JSON, sonst würde der ganze Sektor bzw. alle Routen mitgeschickt
    [JsonIgnore] public Sector Sector { get; set; } = null!;
    [JsonIgnore] public ICollection<Route> Routes { get; set; } = [];
}
