namespace ClimbConnect.API.Models;

/// <summary>
/// Lieblingsgebiet eines Users (#181) – Zwischentabelle User ↔ Gebiet,
/// zusammengesetzter Primärschlüssel (UserId, AreaId).
/// </summary>
public class FavoriteArea
{
    public int UserId { get; set; }
    public int AreaId { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
    public Area Area { get; set; } = null!;
}
