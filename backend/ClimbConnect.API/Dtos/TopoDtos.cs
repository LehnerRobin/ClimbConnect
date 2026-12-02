using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Neues Wandfoto für einen Sektor (#306). Das Foto muss vorher über /api/upload hochgeladen sein.</summary>
public record TopoImageCreateDto(
    [Required] [StringLength(500, MinimumLength = 1)] string  ImageUrl,
    [MaxLength(100)]                                  string? Title = null
);

/// <summary>Titel und Reihenfolge eines Wandfotos ändern.</summary>
public record TopoImageUpdateDto(
    [MaxLength(100)]    string? Title,
    [Range(0, 1000)]    int     SortOrder
);

/// <summary>
/// Linie einer Route auf einem Wandfoto. Punkte relativ zur Bildgröße (0–1) als [x, y],
/// erster Punkt = Einstieg, letzter = Umlenker. Geprüft wird in <see cref="Services.TopoLine"/>.
/// </summary>
public record TopoLineDto(
    [Range(1, int.MaxValue)] int          TopoImageId,
    [Required]               double[][]   Points
);
