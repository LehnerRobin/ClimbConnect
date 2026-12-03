namespace ClimbConnect.API.Models;

/// <summary>
/// Vergangene Session (#242): Kopie des letzten Stands eines Termins für einen Teilnehmer.
/// Wird angelegt, wenn der Termin nach seinem Tag automatisch gelöscht wird, und ist nur für
/// diesen User sichtbar. Termin und Gebiet absichtlich ohne Fremdschlüssel – die Kopie soll
/// auch das Löschen des Gebiets überleben.
/// </summary>
public class ClimbingSession
{
    public int Id { get; set; }

    /// <summary>Wem die Session gehört (wird mit dem Konto gelöscht).</summary>
    public int UserId { get; set; }

    /// <summary>Id des gelöschten Termins – nur als Wert.</summary>
    public int AppointmentId { get; set; }

    public string Title { get; set; } = string.Empty;

    /// <summary>Gebiet zum Verlinken; kann es später nicht mehr geben.</summary>
    public int AreaId { get; set; }
    public string AreaName { get; set; } = string.Empty;

    /// <summary>Startzeitpunkt des Termins (UTC).</summary>
    public DateTime Date { get; set; }
    public string? MeetingPoint { get; set; }
    public string? Description { get; set; }

    public int ParticipantCount { get; set; }

    /// <summary>Benutzernamen der Teilnehmer, mit ", " getrennt.</summary>
    public string ParticipantNames { get; set; } = string.Empty;

    /// <summary>Ø-Grad der Gruppe in französischer Skala (Umrechnung beim Lesen) oder null.</summary>
    public string? AverageGrade { get; set; }

    public bool WasCreator { get; set; }
    public bool CheckedOut { get; set; }

    public DateTime ArchivedAtUtc { get; set; } = DateTime.UtcNow;
}
