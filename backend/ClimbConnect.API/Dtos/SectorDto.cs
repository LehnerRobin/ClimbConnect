using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Daten zum Anlegen und Bearbeiten (POST und PUT sind gleich, #199).</summary>
public record SectorDto(
    [Required] [StringLength(200, MinimumLength = 1)] string  Name,
    [MaxLength(2000)]                                 string? Description

);

/// <summary>
/// Fläche eines Sektors auf dem Gebietsfoto und seine Position von links nach rechts (#370).
/// Points null = Fläche löschen; Position null = unverändert lassen.
/// </summary>
public record SectorOverviewDto(
    double[][]? Points,
    [Range(0, 1000)] int? Position
);
