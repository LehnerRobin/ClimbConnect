using ClimbConnect.API.Services;

namespace ClimbConnect.Tests;

/// <summary>Unit-Tests für die zentrale Grad-Tabelle (#203) – ohne Webserver und Datenbank.</summary>
public class GradeConversionServiceTests
{
    [Theory]
    [InlineData("6a", "french", "6a")]
    [InlineData("6a", "uiaa", "VI")]
    [InlineData("6a", "american", "5.10a")]
    [InlineData("6b", "uiaa", "VII-")]
    [InlineData("5c", "american", "5.9")]
    public void Convert_RechnetInDieGewünschteSkalaUm(string french, string scale, string expected)
    {
        Assert.Equal(expected, GradeConversionService.Convert(french, scale));
    }

    [Fact]
    public void Convert_UnbekannterGrad_GibtNull()
    {
        Assert.Null(GradeConversionService.Convert("12z", "uiaa"));
        Assert.Null(GradeConversionService.Convert(null, "french"));
    }

    [Fact]
    public void Rank_IgnoriertGroßschreibungUndLeerzeichen()
    {
        Assert.Equal(GradeConversionService.Rank("6a+"), GradeConversionService.Rank(" 6A+ "));
        Assert.Equal(-1, GradeConversionService.Rank("unbekannt"));
        Assert.Equal(-1, GradeConversionService.Rank(""));
    }

    [Fact]
    public void Rank_SchwererGradHatHöherenRang()
    {
        Assert.True(GradeConversionService.Rank("6a") < GradeConversionService.Rank("6a+"));
        Assert.True(GradeConversionService.Rank("6a+") < GradeConversionService.Rank("6b"));
        Assert.True(GradeConversionService.Rank("5c") < GradeConversionService.Rank("6a"));
    }

    [Fact]
    public void IsValid_KenntNurGradeAusDerTabelle()
    {
        Assert.True(GradeConversionService.IsValid("7a"));
        Assert.False(GradeConversionService.IsValid("7z"));
        Assert.False(GradeConversionService.IsValid(null));
    }

    [Fact]
    public void AverageGrade_RechnetÜberDenRang()
    {
        // 6a und 6b liegen zwei Ränge auseinander → genau dazwischen liegt 6a+
        Assert.Equal("6a+", GradeConversionService.AverageGrade(new[] { "6a", "6b" }));
        // Unbekannte Grade zählen nicht mit
        Assert.Equal("6a", GradeConversionService.AverageGrade(new[] { "6a", "quatsch", null }));
        Assert.Null(GradeConversionService.AverageGrade(Array.Empty<string?>()));
    }

    [Fact]
    public void GetGrades_IstNachSchwierigkeitSortiertUndPasstZumRang()
    {
        var grades = GradeConversionService.GetGrades();
        for (var i = 0; i < grades.Count; i++)
            Assert.Equal(i, GradeConversionService.Rank(grades[i].French));
    }
}
