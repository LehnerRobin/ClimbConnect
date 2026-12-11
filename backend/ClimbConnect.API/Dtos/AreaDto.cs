using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Daten zum Anlegen und Bearbeiten (POST und PUT sind gleich, #199).</summary>
public record AreaDto(
    [Required] [StringLength(200, MinimumLength = 1)] string  Name,
    [MaxLength(200)]                                  string? Location,
    [MaxLength(2000)]                                 string? Description,
    [MaxLength(500)]                                  string? ImageUrl,
    [Range(-90, 90)]                                  double? Latitude,
    [Range(-180, 180)]                                double? Longitude,
    // Gebietsinfos (#349) – optional, damit ältere Aufrufer weiter funktionieren
    [MaxLength(500)]                                  string? Approach    = null,
    [MaxLength(500)]                                  string? Parking     = null,
    [MaxLength(200)]                                  string? Orientation = null,
    [MaxLength(200)]                                  string? Rock        = null,
    // Sperre (#350)
    [MaxLength(300)]                                  string? ClosureReason = null,
                                                      DateOnly? ClosedFrom  = null,
                                                      DateOnly? ClosedUntil = null,
    // Erschließer (#318)
    [MaxLength(300)]                                  string? DevelopedBy   = null
);
