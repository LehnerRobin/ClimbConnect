using System.Net.Http.Json;
using System.Text.Json;
using ClimbConnect.API.Data;
using ClimbConnect.API.Models;
using Microsoft.Extensions.DependencyInjection;

namespace ClimbConnect.Tests;

/// <summary>Gebiete nach Ø-Schwierigkeit, Routen je Gradbereich (#360).</summary>
public class AreaDifficultyTests : IClassFixture<ClimbConnectFactory>
{
    private readonly ClimbConnectFactory _factory;

    public AreaDifficultyTests(ClimbConnectFactory factory) => _factory = factory;

    /// <summary>Drei Gebiete mit gemeinsamem Namensteil, damit die Suche nur sie liefert.</summary>
    private async Task<string> SeedAsync()
    {
        var tag = $"Schwer{Guid.NewGuid():N}"[..14];
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        async Task Area(string name, params string?[] grades)
        {
            var area = new Area { Name = $"{tag} {name}" };
            db.Add(area);
            await db.SaveChangesAsync();
            var sector = new Sector { AreaId = area.Id, Name = "S" };
            db.Add(sector);
            await db.SaveChangesAsync();
            foreach (var g in grades) db.Add(new Route { SectorId = sector.Id, Name = $"R{g}", Grade = g });
            await db.SaveChangesAsync();
        }

        await Area("Mittel", "6a", "6b", "7a", "5c");
        await Area("Leicht", "4a", "5a", "5b");
        await Area("Leer");                         // ohne Routen → am Ende
        await Area("Schwer", "7b", "7c", "8a", null); // Route ohne Grad zählt nicht
        return tag;
    }

    private async Task<List<JsonElement>> AreasAsync(string tag, string query = "") =>
        (await _factory.CreateClient().GetFromJsonAsync<JsonElement>($"/api/areas?search={tag}&pageSize=100{query}"))
            .GetProperty("items").EnumerateArray().ToList();

    private static string Short(JsonElement a) => a.GetProperty("name").GetString()!.Split(' ')[1];

    [Fact]
    public async Task Standard_LeichtNachSchwer_OhneRoutenAmEnde()
    {
        var tag = await SeedAsync();
        Assert.Equal(new[] { "Leicht", "Mittel", "Schwer", "Leer" }, (await AreasAsync(tag)).Select(Short));
    }

    [Fact]
    public async Task UmgedrehtUndAlphabetisch()
    {
        var tag = await SeedAsync();
        Assert.Equal(new[] { "Schwer", "Mittel", "Leicht", "Leer" }, (await AreasAsync(tag, "&sort=hard")).Select(Short));
        Assert.Equal(new[] { "Leer", "Leicht", "Mittel", "Schwer" }, (await AreasAsync(tag, "&sort=name")).Select(Short));
    }

    [Fact]
    public async Task DurchschnittUndGradbereiche()
    {
        var tag = await SeedAsync();
        var mittel = (await AreasAsync(tag)).Single(a => Short(a) == "Mittel");

        var groups = mittel.GetProperty("gradeGroups").EnumerateArray()
            .Select(g => $"{g.GetProperty("group").GetString()}:{g.GetProperty("count").GetInt32()}");
        Assert.Equal(new[] { "5:1", "6:2", "7:1" }, groups);
        Assert.False(string.IsNullOrEmpty(mittel.GetProperty("averageGrade").GetString()));

        var leer = (await AreasAsync(tag)).Single(a => Short(a) == "Leer");
        Assert.Equal(JsonValueKind.Null, leer.GetProperty("averageGrade").ValueKind);
        Assert.Empty(leer.GetProperty("gradeGroups").EnumerateArray());
    }

    [Fact]
    public async Task DurchschnittInDerGewünschtenSkala()
    {
        var tag = await SeedAsync();
        var leicht = (await AreasAsync(tag, "&scale=uiaa")).Single(a => Short(a) == "Leicht");
        // 4a, 5a, 5b → Ø-Rang rundet auf 5a
        Assert.Equal(ClimbConnect.API.Services.GradeConversionService.Convert("5a", "uiaa"),
                     leicht.GetProperty("averageGrade").GetString());
    }
}
