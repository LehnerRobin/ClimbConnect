using System.Text.Json;

namespace ClimbConnect.API.Services;

/// <summary>
/// Hilfen für die Routenlinie auf einem Wandfoto (#306): prüfen, speichern und wieder lesen.
/// Die Linie ist eine Liste von Punkten [x, y], jeweils relativ zur Bildgröße (0 = links/oben,
/// 1 = rechts/unten). So passt sie auf jede Bildschirmgröße, ohne die Pixel des Fotos zu kennen.
/// </summary>
public static class TopoLine
{
    /// <summary>Mindestens Einstieg und Umlenker.</summary>
    public const int MinPoints = 2;

    /// <summary>Obergrenze, damit niemand riesige Datenmengen speichert – 100 Punkte reichen locker.</summary>
    public const int MaxPoints = 100;

    /// <summary>
    /// Prüft die Punkte einer Linie.
    /// </summary>
    /// <param name="points">Die Punkte aus dem Request.</param>
    /// <returns>Deutsche Fehlermeldung oder null, wenn die Linie gültig ist.</returns>
    public static string? Validate(double[][]? points)
    {
        if (points is null || points.Length < MinPoints)
            return $"Eine Linie braucht mindestens {MinPoints} Punkte (Einstieg und Umlenker).";
        if (points.Length > MaxPoints)
            return $"Eine Linie darf höchstens {MaxPoints} Punkte haben.";

        foreach (var point in points)
        {
            if (point is null || point.Length != 2)
                return "Jeder Punkt braucht genau zwei Werte [x, y].";
            if (point.Any(v => double.IsNaN(v) || v < 0 || v > 1))
                return "Punkte müssen zwischen 0 und 1 liegen (relativ zur Bildgröße).";
        }
        return null;
    }

    /// <summary>
    /// Macht aus den (geprüften) Punkten den JSON-Text für die Datenbank.
    /// Auf 4 Nachkommastellen gerundet – das ist bei einem 2000-px-Foto genauer als 1 Pixel.
    /// </summary>
    public static string Serialize(double[][] points) =>
        JsonSerializer.Serialize(points.Select(p => new[] { Math.Round(p[0], 4), Math.Round(p[1], 4) }));

    /// <summary>
    /// Liest die gespeicherte Linie wieder als Punkte. Gibt null zurück, wenn keine Linie
    /// gespeichert ist oder der Text kaputt ist (dann zeigt das Frontend einfach keine Linie).
    /// </summary>
    public static double[][]? Parse(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try
        {
            return JsonSerializer.Deserialize<double[][]>(json);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
