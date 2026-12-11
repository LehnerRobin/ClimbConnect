namespace ClimbConnect.API.Services;

/// <summary>Ein Zeitraum mit Sonne auf der Wand, in österreichischer Ortszeit.</summary>
public record SunWindow(TimeOnly From, TimeOnly To);

/// <summary>
/// Sonne oder Schatten (#323): berechnet, wann die Sonne auf eine senkrechte Wand scheint.
///
/// Grundlage sind die Formeln des NOAA-Sonnenrechners (Deklination, Zeitgleichung,
/// Stundenwinkel → Sonnenhöhe und Azimut). Genauigkeit etwa 1 Minute; Berge, Bäume und
/// Nachbarwände werden nicht berücksichtigt, deshalb gelten die Zeiten nur ungefähr.
/// Reine Mathematik, kein externer Dienst.
/// </summary>
public static class SunExposure
{
    /// <summary>Schrittweite der Tagesberechnung.</summary>
    public static readonly TimeSpan Step = TimeSpan.FromMinutes(5);

    /// <summary>
    /// Sonnenstand zu einem Zeitpunkt (UTC): Höhe über dem Horizont und Azimut
    /// (0 = Nord, 90 = Ost, 180 = Süd, 270 = West), jeweils in Grad.
    /// </summary>
    public static (double Altitude, double Azimuth) Position(DateTime utc, double latitude, double longitude)
    {
        // Julianisches Jahrhundert seit J2000
        var julianDay = utc.ToOADate() + 2415018.5;
        var t = (julianDay - 2451545.0) / 36525.0;

        // Mittlere Länge und mittlere Anomalie der Sonne, Exzentrizität der Erdbahn
        var meanLong = Mod360(280.46646 + t * (36000.76983 + t * 0.0003032));
        var meanAnom = 357.52911 + t * (35999.05029 - 0.0001537 * t);
        var ecc      = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);

        // Mittelpunktsgleichung → wahre und scheinbare Länge
        var center = Sin(meanAnom) * (1.914602 - t * (0.004817 + 0.000014 * t))
                   + Sin(2 * meanAnom) * (0.019993 - 0.000101 * t)
                   + Sin(3 * meanAnom) * 0.000289;
        var omega        = 125.04 - 1934.136 * t;
        var apparentLong = meanLong + center - 0.00569 - 0.00478 * Sin(omega);

        // Schiefe der Ekliptik → Deklination der Sonne
        var obliquity = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
                      + 0.00256 * Cos(omega);
        var declination = Asin(Sin(obliquity) * Sin(apparentLong));

        // Zeitgleichung in Minuten: Unterschied zwischen wahrer und mittlerer Sonnenzeit
        var y = Math.Pow(Tan(obliquity / 2), 2);
        var equationOfTime = 4 * Deg(
              y * Sin(2 * meanLong)
            - 2 * ecc * Sin(meanAnom)
            + 4 * ecc * y * Sin(meanAnom) * Cos(2 * meanLong)
            - 0.5 * y * y * Sin(4 * meanLong)
            - 1.25 * ecc * ecc * Sin(2 * meanAnom));

        // Wahre Ortszeit → Stundenwinkel (0 = Sonne steht im Süden)
        var minutes   = utc.TimeOfDay.TotalMinutes;
        var solarTime = Mod(minutes + equationOfTime + 4 * longitude, 1440);
        var hourAngle = solarTime / 4 - 180;

        // Zenitwinkel und Höhe
        var cosZenith = Math.Clamp(
            Sin(latitude) * Sin(declination) + Cos(latitude) * Cos(declination) * Cos(hourAngle), -1, 1);
        var zenith   = Deg(Math.Acos(cosZenith));
        var altitude = 90 - zenith;

        // Azimut von Nord im Uhrzeigersinn
        var denominator = Cos(latitude) * Sin(zenith);
        double azimuth;
        if (Math.Abs(denominator) < 1e-9)
        {
            azimuth = latitude > 0 ? 180 : 0;
        }
        else
        {
            var cosAz = Math.Clamp((Sin(latitude) * cosZenith - Sin(declination)) / denominator, -1, 1);
            var az = Deg(Math.Acos(cosAz));
            azimuth = hourAngle > 0 ? Mod360(az + 180) : Mod360(540 - az);
        }
        return (altitude, azimuth);
    }

    /// <summary>
    /// Scheint die Sonne auf eine senkrechte Wand, die in Richtung <paramref name="orientation"/>
    /// schaut? Ja, wenn die Sonne über dem Horizont steht und weniger als 90° seitlich der
    /// Blickrichtung der Wand liegt.
    /// </summary>
    public static bool HitsWall(double altitude, double azimuth, int orientation)
    {
        if (altitude <= 0) return false;
        var diff = Math.Abs(Mod(azimuth - orientation + 180, 360) - 180);
        return diff < 90;
    }

    /// <summary>
    /// Alle Zeiträume eines Tages (österreichische Zeit), in denen die Sonne auf die Wand scheint,
    /// in 5-Minuten-Schritten. Mehrere Zeiträume sind möglich (Nordwand im Sommer: morgens und abends).
    /// </summary>
    public static IReadOnlyList<SunWindow> Windows(DateOnly day, double latitude, double longitude, int orientation)
    {
        var windows = new List<SunWindow>();
        var startLocal = day.ToDateTime(TimeOnly.MinValue);
        TimeOnly? from = null;
        TimeOnly last = TimeOnly.MinValue;

        for (var local = startLocal; local < startLocal.AddDays(1); local += Step)
        {
            // Sommerzeit-Lücke (z. B. 02:00–03:00 am Umstellungstag) überspringen
            if (AppTime.Vienna.IsInvalidTime(local)) continue;

            var utc = TimeZoneInfo.ConvertTimeToUtc(local, AppTime.Vienna);
            var (altitude, azimuth) = Position(utc, latitude, longitude);
            var time = TimeOnly.FromDateTime(local);

            if (HitsWall(altitude, azimuth, orientation))
            {
                from ??= time;
                last = time;
            }
            else if (from is not null)
            {
                windows.Add(new SunWindow(from.Value, last));
                from = null;
            }
        }
        if (from is not null) windows.Add(new SunWindow(from.Value, last));
        return windows;
    }

    // ── Hilfsfunktionen in Grad ─────────────────────────────────────────
    private static double Rad(double deg) => deg * Math.PI / 180;
    private static double Deg(double rad) => rad * 180 / Math.PI;
    private static double Sin(double deg) => Math.Sin(Rad(deg));
    private static double Cos(double deg) => Math.Cos(Rad(deg));
    private static double Tan(double deg) => Math.Tan(Rad(deg));
    private static double Asin(double x) => Deg(Math.Asin(x));
    private static double Mod(double value, double m) => ((value % m) + m) % m;
    private static double Mod360(double value) => Mod(value, 360);
}
