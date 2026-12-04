using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using ClimbConnect.API.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace ClimbConnect.Tests;

/// <summary>Wetter-Ersatz: liefert eine feste Antwort und zählt die Aufrufe.</summary>
public class FakeWeatherSource : IWeatherSource
{
    public int Calls;
    public bool Fail;

    public const string Json = """
    {"current":{"time":"2026-12-04T10:00","temperature_2m":3.5,"weather_code":61,"wind_speed_10m":12.1,"precipitation":0.4},
     "daily":{"time":["2026-12-04","2026-12-05","2026-12-06","2026-12-07","2026-12-08","2026-12-09","2026-12-10"],
              "weather_code":[61,0,2,3,45,71,95],
              "temperature_2m_max":[5.0,8.1,7.0,6.0,4.0,1.0,9.0],
              "temperature_2m_min":[-1.0,0.2,1.0,0.0,-2.0,-4.0,3.0],
              "precipitation_sum":[2.4,0.0,0.0,0.1,0.0,5.5,12.0],
              "precipitation_probability_max":[80,5,10,20,null,60,90],
              "wind_speed_10m_max":[20.0,8.0,9.0,10.0,4.0,15.0,40.0]}}
    """;

    public Task<string> FetchAsync(double latitude, double longitude, CancellationToken ct = default)
    {
        Interlocked.Increment(ref Calls);
        if (Fail) throw new HttpRequestException("offline (Test)");
        return Task.FromResult(Json);
    }
}

/// <summary>Factory mit Wetter-Ersatz statt echter Anfrage an Open-Meteo.</summary>
public class WeatherFactory : ClimbConnectFactory
{
    public FakeWeatherSource Source { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services =>
        {
            foreach (var d in services.Where(d => d.ServiceType == typeof(IWeatherSource)).ToList()) services.Remove(d);
            services.AddSingleton<IWeatherSource>(Source);
        });
    }
}

/// <summary>Wetter beim Gebiet für 7 Tage (#348).</summary>
public class WeatherTests : IClassFixture<WeatherFactory>
{
    private readonly WeatherFactory _factory;

    public WeatherTests(WeatherFactory factory) => _factory = factory;

    private async Task<int> SeedAreaAsync(double? lat, double? lon)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var area = new Area { Name = $"Wetter_{Guid.NewGuid()}", Latitude = lat, Longitude = lon };
        db.Add(area);
        await db.SaveChangesAsync();
        return area.Id;
    }

    [Fact]
    public async Task Wetter_JetztUndSiebenTage()
    {
        var id = await SeedAreaAsync(47.11, 13.11);
        var json = await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas/{id}/weather");

        var current = json.GetProperty("current");
        Assert.Equal(3.5, current.GetProperty("temperature").GetDouble());
        Assert.Equal("Leichter Regen", current.GetProperty("description").GetString());

        var days = json.GetProperty("days").EnumerateArray().ToList();
        Assert.Equal(7, days.Count);
        Assert.Equal("2026-12-05", days[1].GetProperty("date").GetString());
        Assert.Equal("Sonnig", days[1].GetProperty("description").GetString());
        Assert.Equal(8.1, days[1].GetProperty("tempMax").GetDouble());
        Assert.Equal(5, days[1].GetProperty("precipitationProbability").GetInt32());
        // Fehlende Regenwahrscheinlichkeit bleibt leer statt 0
        Assert.Equal(JsonValueKind.Null, days[4].GetProperty("precipitationProbability").ValueKind);
        Assert.Equal("Gewitter", days[6].GetProperty("description").GetString());
    }

    [Fact]
    public async Task Wetter_WirdZwischengespeichert()
    {
        var id = await SeedAreaAsync(47.22, 13.22);
        var client = _factory.CreateClient();
        var before = _factory.Source.Calls;
        await client.GetAsync($"/api/areas/{id}/weather");
        await client.GetAsync($"/api/areas/{id}/weather");
        Assert.Equal(before + 1, _factory.Source.Calls);
    }

    [Fact]
    public async Task AlleGebiete_NurMitKoordinaten_UndGewuenschteTage()
    {
        var withCoords = await SeedAreaAsync(47.44, 13.44);
        var without = await SeedAreaAsync(null, null);
        var list = await _factory.CreateClient().GetFromJsonAsync<JsonElement>("/api/areas/weather?days=2");

        var ids = list.EnumerateArray().Select(e => e.GetProperty("areaId").GetInt32()).ToList();
        Assert.Contains(withCoords, ids);
        Assert.DoesNotContain(without, ids);
        var mine = list.EnumerateArray().First(e => e.GetProperty("areaId").GetInt32() == withCoords);
        Assert.Equal(2, mine.GetProperty("days").GetArrayLength());
        Assert.Equal("2026-12-04", mine.GetProperty("days")[0].GetProperty("date").GetString());
    }

    [Fact]
    public async Task AlleGebiete_TageWerdenBegrenzt()
    {
        await SeedAreaAsync(47.55, 13.55);
        var list = await _factory.CreateClient().GetFromJsonAsync<JsonElement>("/api/areas/weather?days=99");
        Assert.All(list.EnumerateArray(), e => Assert.Equal(7, e.GetProperty("days").GetArrayLength()));
        var standard = await _factory.CreateClient().GetFromJsonAsync<JsonElement>("/api/areas/weather");
        Assert.All(standard.EnumerateArray(), e => Assert.Equal(3, e.GetProperty("days").GetArrayLength()));
    }

    [Fact]
    public async Task OhneKoordinaten_Gibt204_UnbekanntesGebiet404()
    {
        var id = await SeedAreaAsync(null, null);
        var client = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync($"/api/areas/{id}/weather")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/areas/999999/weather")).StatusCode);
    }

    [Fact]
    public async Task OpenMeteoNichtErreichbar_Gibt503()
    {
        var id = await SeedAreaAsync(47.33, 13.33);
        _factory.Source.Fail = true;
        try
        {
            var response = await _factory.CreateClient().GetAsync($"/api/areas/{id}/weather");
            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        }
        finally { _factory.Source.Fail = false; }
    }

    [Fact]
    public async Task AlteVorhersage_WirdBeiAusfallWeiterverwendet()
    {
        var source = new FakeWeatherSource();
        var service = new WeatherService(source, NullLogger<WeatherService>.Instance);
        Assert.NotNull(await service.GetAsync(1, 1));
        source.Fail = true;
        // Noch im Cache → keine neue Anfrage nötig, Ergebnis kommt weiter
        Assert.NotNull(await service.GetAsync(1, 1));
    }

    [Theory]
    [InlineData(0, "Sonnig")]
    [InlineData(63, "Regen")]
    [InlineData(73, "Schneefall")]
    [InlineData(99, "Gewitter mit Hagel")]
    [InlineData(1234, "Unbekannt")]
    public void Wettercode_WirdÜbersetzt(int code, string expected) =>
        Assert.Equal(expected, WeatherService.Describe(code));
}
