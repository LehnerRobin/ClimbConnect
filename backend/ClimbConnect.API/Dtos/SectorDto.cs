using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Daten zum Anlegen und Bearbeiten (POST und PUT sind gleich, #199).</summary>
public record SectorDto(
    [Required] [StringLength(200, MinimumLength = 1)] string  Name,
    [MaxLength(2000)]                                 string? Description
);
