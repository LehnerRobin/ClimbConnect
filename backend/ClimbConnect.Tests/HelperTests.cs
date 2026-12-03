using System.Security.Claims;
using ClimbConnect.API.Extensions;
using ClimbConnect.API.Services;

namespace ClimbConnect.Tests;

/// <summary>Gemeinsame Hilfsmethoden aus dem Refactoring (#199).</summary>
public class HelperTests
{
    [Theory]
    [InlineData(null, null, 1, 20)]
    [InlineData(0, 0, 1, 1)]
    [InlineData(-5, 500, 1, 100)]
    [InlineData(3, 10, 3, 10)]
    public void Paging_Normalize_BegrenztSeiteUndGröße(int? page, int? size, int expPage, int expSize)
    {
        Assert.Equal((expPage, expSize), Paging.Normalize(page, size));
    }

    [Fact]
    public void Paging_TakePage_NimmtDieRichtigeSeite()
    {
        var items = Enumerable.Range(1, 25).AsQueryable();
        Assert.Equal(new[] { 21, 22, 23, 24, 25 }, items.TakePage(3, 10).ToArray());
    }

    [Fact]
    public void GetUserId_LiestIdAusDemTokenOderGibtNull()
    {
        var eingeloggt = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, "42") }, "jwt"));
        Assert.Equal(42, eingeloggt.GetUserId());
        Assert.Null(new ClaimsPrincipal(new ClaimsIdentity()).GetUserId());
    }
}
