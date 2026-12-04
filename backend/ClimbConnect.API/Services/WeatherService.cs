using System.Collections.Concurrent;
using System.Globalization;
using System.Text.Json;

namespace ClimbConnect.API.Services;

/// <summary>Aktuelles Wetter an einem Ort (#348).</summary>
public record CurrentWeather(string Time, double Temperature, int WeatherCode, string Description,
                             double WindSpeed, double Precipitation);

/// <summary>Vorhersage für einen Tag (#348). Temperaturen in °C, Regen in mm, Wind in km/h.</summary>
public record DailyWeather(string Date, int WeatherCode, string Description, double TempMax, double TempMin,
                           double PrecipitationSum, int? PrecipitationProbability, double WindSpeedMax);

/// <summary>Wetter jetzt und für die nächsten 7 Tage.</summary>
public record WeatherForecast(CurrentWeather Current, IReadOnlyList<DailyWeather> Days, DateTime FetchedAtUtc);

/// <summary>Kurz-Vorhersage eines Gebiets für die Karte (#380).</summary>
public record AreaWeatherSummary(int AreaId, IReadOnlyList<DailyWeather> Days);

/// <summary>Holt die rohe Vorhersage – austauschbar, damit Tests ohne Internet laufen.</summary>
public interface IWeatherSource
{
    /// <summary>Antwort von Open-Meteo als JSON-Text.</summary>
    Task<string> FetchAsync(double latitude, double longitude, CancellationToken ct = default);
}

/// <summary>
/// Open-Meteo (kostenlos, ohne API-Schlüssel). Der Server fragt an – die Besucher selbst
/// verbinden sich nie mit Open-Meteo, ihre IP-Adresse wird also nicht weitergegeben.
/// </summary>
public class OpenMeteoSource(HttpClient http) : IWeatherSource
{
    /// <inheritdoc />
    public Task<string> FetchAsync(double latitude, double longitude, CancellationToken ct = default)
    {
        var lat = latitude.ToString("0.####", CultureInfo.InvariantCulture);
        var lon = longitude.ToString("0.####", CultureInfo.InvariantCulture);
        var url = "https://api.open-meteo.com/v1/forecast"
                + $"?latitude={lat}&longitude={lon}"
                + "&current=temperature_2m,weather_code,wind_speed_10m,precipitation"
                + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,"
                + "precipitation_probability_max,wind_speed_10m_max"
                + "&timezone=Europe%2FVienna&forecast_days=7";
        return http.GetStringAsync(url, ct);
    }
}

/// <summary>
/// Wetter für Gebiete (#348): liest die Vorhersage und merkt sie sich 30 Minuten pro Ort,
/// damit nicht jeder Seitenaufruf eine Anfrage an Open-Meteo auslöst.
/// </summary>
public class WeatherService(IWeatherSource source, ILogger<WeatherService> logger)
{
    /// <summary>So lange gilt eine geholte Vorhersage.</summary>
    public static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(30);

    private readonly ConcurrentDictionary<string, WeatherForecast> _cache = new();

    /// <summary>Vorhersage für die Koordinaten oder null, wenn Open-Meteo gerade nicht antwortet.</summary>
    public async Task<WeatherForecast?> GetAsync(double latitude, double longitude, CancellationToken ct = default)
    {
        // Auf ~1 km runden: nahe Gebiete teilen sich einen Eintrag
        var key = $"{Math.Round(latitude, 2).ToString(CultureInfo.InvariantCulture)}," +
                  $"{Math.Round(longitude, 2).ToString(CultureInfo.InvariantCulture)}";
        if (_cache.TryGetValue(key, out var cached) && DateTime.UtcNow - cached.FetchedAtUtc < CacheDuration)
            return cached;

        try
        {
            var forecast = Parse(await source.FetchAsync(latitude, longitude, ct), DateTime.UtcNow);
            _cache[key] = forecast;
            return forecast;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException or KeyNotFoundException or InvalidOperationException)
        {
            logger.LogWarning("Wetter für {Key} nicht verfügbar: {Message}", key, ex.Message);
            // Lieber eine ältere Vorhersage als gar keine
            return cached;
        }
    }

    /// <summary>Wandelt die Open-Meteo-Antwort in unsere Darstellung um.</summary>
    public static WeatherForecast Parse(string json, DateTime fetchedAtUtc)
    {
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        var c = root.GetProperty("current");
        var currentCode = c.GetProperty("weather_code").GetInt32();
        var current = new CurrentWeather(
            c.GetProperty("time").GetString()!,
            c.GetProperty("temperature_2m").GetDouble(),
            currentCode, Describe(currentCode),
            c.GetProperty("wind_speed_10m").GetDouble(),
            c.GetProperty("precipitation").GetDouble());

        var d = root.GetProperty("daily");
        var dates = d.GetProperty("time").EnumerateArray().Select(e => e.GetString()!).ToList();
        double Num(string name, int i) => d.GetProperty(name)[i].ValueKind == JsonValueKind.Number ? d.GetProperty(name)[i].GetDouble() : 0;
        int? Prob(int i) => d.GetProperty("precipitation_probability_max")[i].ValueKind == JsonValueKind.Number
            ? (int)Math.Round(d.GetProperty("precipitation_probability_max")[i].GetDouble()) : null;

        var days = dates.Select((date, i) =>
        {
            var code = (int)Num("weather_code", i);
            return new DailyWeather(date, code, Describe(code),
                Num("temperature_2m_max", i), Num("temperature_2m_min", i),
                Num("precipitation_sum", i), Prob(i), Num("wind_speed_10m_max", i));
        }).ToList();

        return new WeatherForecast(current, days, fetchedAtUtc);
    }

    /// <summary>WMO-Wettercode → kurze deutsche Beschreibung.</summary>
    public static string Describe(int code) => code switch
    {
        0                    => "Sonnig",
        1                    => "Überwiegend sonnig",
        2                    => "Teilweise bewölkt",
        3                    => "Bedeckt",
        45 or 48             => "Nebel",
        51 or 53 or 55       => "Nieselregen",
        56 or 57             => "Gefrierender Nieselregen",
        61                   => "Leichter Regen",
        63                   => "Regen",
        65                   => "Starker Regen",
        66 or 67             => "Gefrierender Regen",
        71                   => "Leichter Schneefall",
        73                   => "Schneefall",
        75                   => "Starker Schneefall",
        77                   => "Schneegriesel",
        80 or 81             => "Regenschauer",
        82                   => "Heftige Regenschauer",
        85 or 86             => "Schneeschauer",
        95                   => "Gewitter",
        96 or 99             => "Gewitter mit Hagel",
        _                    => "Unbekannt"
    };
}
