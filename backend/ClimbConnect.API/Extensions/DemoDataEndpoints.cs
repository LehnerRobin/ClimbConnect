using ClimbConnect.API.Services;

namespace ClimbConnect.API.Extensions;

/// <summary>
/// Admin: erfundene Beispiel-Gebiete von der Live-Seite entfernen (#315).
/// Erst die Vorschau abrufen, dann bewusst löschen.
/// </summary>
public static class DemoDataEndpoints
{
    public static void MapDemoDataEndpoints(this IEndpointRouteBuilder app)
    {
        // Vorschau: was würde gelöscht, was hängt daran (Begehungen, Termine, …)?
        app.MapGet("/api/admin/demo-data", async (DemoDataService service) =>
            Results.Ok(await service.PreviewAsync()))
        .WithName("PreviewDemoData")
        .WithTags("Admin")
        .RequireAuthorization("Admin");

        // Löschen – gibt zurück, was entfernt wurde
        app.MapDelete("/api/admin/demo-data", async (DemoDataService service) =>
            Results.Ok(await service.RemoveAsync()))
        .WithName("RemoveDemoData")
        .WithTags("Admin")
        .RequireAuthorization("Admin");
    }
}
