using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>
/// Neuer Safety-Report (#224). Genau eines von AreaId, SectorId oder RouteId muss gesetzt sein.
/// Die Meldung ist danach nicht öffentlich, sondern wartet auf die Prüfung durch das Team.
/// </summary>
public record ReportCreateDto(
    int?                                               AreaId,
    int?                                               RouteId,
    [Required] [StringLength(2000, MinimumLength = 1)] string  Text,
    [MaxLength(500)]                                   string? PhotoUrl,
    [Required] [MaxLength(10)]                         string  Severity,
    int?                                               SectorId = null
);
