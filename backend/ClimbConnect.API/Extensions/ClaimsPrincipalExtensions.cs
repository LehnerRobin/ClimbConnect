using System.Security.Claims;

namespace ClimbConnect.API.Extensions;

/// <summary>
/// Hilfsmethoden für den eingeloggten User (#199) – statt die User-ID in jedem Endpoint
/// selbst aus dem Token zu lesen.
/// </summary>
public static class ClaimsPrincipalExtensions
{
    /// <summary>
    /// Id des eingeloggten Users aus dem JWT-Claim <c>NameIdentifier</c>,
    /// oder null, wenn niemand eingeloggt ist bzw. der Claim fehlt.
    /// </summary>
    public static int? GetUserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
