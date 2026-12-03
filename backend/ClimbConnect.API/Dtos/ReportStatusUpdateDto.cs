using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>
/// Status eines Reports ändern (Admin): "Approved" (freigeben), "Rejected" (ablehnen),
/// "Resolved" (behoben, optional mit Notiz) oder zurück auf "Pending".
/// </summary>
public record ReportStatusUpdateDto(
    [Required] [MaxLength(20)] string  Status,
    [MaxLength(1000)]          string? Note = null
);

/// <summary>
/// Report vor der Freigabe anpassen (Admin, #224): Text, Schweregrad und Zuordnung.
/// Genau eines von AreaId, SectorId oder RouteId muss gesetzt sein.
/// </summary>
public record ReportUpdateDto(
    [Required] [StringLength(2000, MinimumLength = 1)] string Text,
    [Required] [MaxLength(10)]                         string Severity,
    int? AreaId,
    int? SectorId,
    int? RouteId
);
