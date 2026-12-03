using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Daten zum Anlegen und Bearbeiten (POST und PUT sind gleich, #199).</summary>
public record RouteDto(
    [Required] [StringLength(200, MinimumLength = 1)] string  Name,
    [MaxLength(20)] [FrenchGrade]                     string? Grade,
    [Range(1, 3000)]                                  int?    LengthMeters,
    [MaxLength(100)]                                  string? Style,
    [MaxLength(2000)]                                 string? Description
);
