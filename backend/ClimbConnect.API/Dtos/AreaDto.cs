using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Daten zum Anlegen und Bearbeiten (POST und PUT sind gleich, #199).</summary>
public record AreaDto(
    [Required] [StringLength(200, MinimumLength = 1)] string  Name,
    [MaxLength(200)]                                  string? Location,
    [MaxLength(2000)]                                 string? Description,
    [MaxLength(500)]                                  string? ImageUrl,
    [Range(-90, 90)]                                  double? Latitude,
    [Range(-180, 180)]                                double? Longitude
);
