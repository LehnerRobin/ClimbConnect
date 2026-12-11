using ClimbConnect.API.Services;

namespace ClimbConnect.Tests;

/// <summary>
/// Sonne oder Schatten (#323): Unit-Tests der Sonnenstands-Berechnung mit bekannten Werten für Linz.
///
/// Referenzwerte (Linz, 48,31° N / 14,29° O, österreichische Ortszeit), unabhängig berechnet mit
/// der klassischen Formel für den Stundenwinkel (cos H = −tan φ · tan δ, Sonnenmitte am Horizont,
/// ohne Lichtbrechung – deshalb ein paar Minuten später/früher als Kalenderwerte):
/// - 21.06. (MESZ): Höchststand 13:05, Sonnenmitte über dem Horizont 05:08–21:01,
///   Sonne genau im Osten 08:36, genau im Westen 17:34
/// - 21.12. (MEZ): Höchststand 12:01, Sonnenmitte über dem Horizont 07:58–16:05
/// Wegen der 5-Minuten-Schritte gilt eine Toleranz von ±6 Minuten.
/// </summary>
public class SunExposureTests
{
    private const double Lat = 48.31, Lon = 14.29;
    private static readonly DateOnly Summer = new(2026, 6, 21);
    private static readonly DateOnly Winter = new(2026, 12, 21);

    private static void Near(string expected, TimeOnly actual, int toleranceMinutes = 6)
    {
        var diff = Math.Abs((actual.ToTimeSpan() - TimeOnly.Parse(expected).ToTimeSpan()).TotalMinutes);
        Assert.True(diff <= toleranceMinutes, $"erwartet ca. {expected}, berechnet {actual:HH:mm}");
    }

    [Fact]
    public void Sonnenhoechststand_StehtImSueden()
    {
        // 21.06., 13:05 MESZ = 11:05 UTC
        var (altitude, azimuth) = SunExposure.Position(new DateTime(2026, 6, 21, 11, 5, 0, DateTimeKind.Utc), Lat, Lon);
        Assert.InRange(azimuth, 178, 182);
        // Höchststand = 90° − Breite + 23,44° ≈ 65,1°
        Assert.InRange(altitude, 64.5, 65.7);
    }

    [Fact]
    public void Suedwand_Sommer_SymmetrischUmMittag()
    {
        var windows = SunExposure.Windows(Summer, Lat, Lon, 180);
        var w = Assert.Single(windows);
        // Sonne zwischen Ost (90°) und West (270°): 08:36–17:34, Mitte = Höchststand 13:05
        Near("08:36", w.From);
        Near("17:34", w.To);
        var middle = TimeOnly.FromTimeSpan((w.From.ToTimeSpan() + w.To.ToTimeSpan()) / 2);
        Near("13:05", middle);
    }

    [Fact]
    public void Ostwand_Sommer_VonSonnenaufgangBisMittag()
    {
        var w = Assert.Single(SunExposure.Windows(Summer, Lat, Lon, 90));
        Near("05:08", w.From);
        Near("13:05", w.To);
    }

    [Fact]
    public void Westwand_Sommer_VonMittagBisSonnenuntergang()
    {
        var w = Assert.Single(SunExposure.Windows(Summer, Lat, Lon, 270));
        Near("13:05", w.From);
        Near("21:01", w.To);
    }

    [Fact]
    public void Nordwand_Sommer_MorgensUndAbends()
    {
        var windows = SunExposure.Windows(Summer, Lat, Lon, 0);
        Assert.Equal(2, windows.Count);
        // Morgens bis die Sonne im Osten steht, abends ab Westen
        Near("05:08", windows[0].From);
        Near("08:36", windows[0].To);
        Near("17:34", windows[1].From);
        Near("21:01", windows[1].To);
    }

    [Fact]
    public void Nordwand_Winter_KeineSonne()
    {
        Assert.Empty(SunExposure.Windows(Winter, Lat, Lon, 0));
    }

    [Fact]
    public void Suedwand_Winter_VonAufgangBisUntergang_InWinterzeit()
    {
        var w = Assert.Single(SunExposure.Windows(Winter, Lat, Lon, 180));
        Near("07:58", w.From);
        Near("16:05", w.To);
    }

    [Theory]
    [InlineData(10, 180, 180, true)]   // Sonne genau vor der Wand
    [InlineData(10, 260, 180, true)]   // 80° seitlich – streift die Wand noch
    [InlineData(10, 275, 180, false)]  // hinter der Wand
    [InlineData(10, 350, 10, true)]    // über Nord hinweg: 20° Unterschied
    [InlineData(-1, 180, 180, false)]  // unter dem Horizont
    public void HitsWall_Winkel(double altitude, double azimuth, int orientation, bool expected)
    {
        Assert.Equal(expected, SunExposure.HitsWall(altitude, azimuth, orientation));
    }

    [Fact]
    public void Sommerzeitumstellung_KeinAbsturz()
    {
        // 29.03.2026: 02:00 → 03:00 – die fehlende Stunde wird übersprungen
        var w = Assert.Single(SunExposure.Windows(new DateOnly(2026, 3, 29), Lat, Lon, 180));
        Assert.True(w.From < w.To);
    }
}
