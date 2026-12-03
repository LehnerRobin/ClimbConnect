namespace ClimbConnect.API.Services;

/// <summary>
/// Gemeinsame Paginierung für Listen-Endpoints (#199): Seite ab 1, Seitengröße 1–100 (Standard 20).
/// </summary>
public static class Paging
{
    /// <summary>Standard-Seitengröße, wenn keine angegeben ist.</summary>
    public const int DefaultPageSize = 20;

    /// <summary>Größte erlaubte Seitengröße.</summary>
    public const int MaxPageSize = 100;

    /// <summary>Macht aus den optionalen Query-Parametern gültige Werte.</summary>
    public static (int Page, int PageSize) Normalize(int? page, int? pageSize) =>
        (Math.Max(1, page ?? 1), Math.Clamp(pageSize ?? DefaultPageSize, 1, MaxPageSize));

    /// <summary>Überspringt die vorherigen Seiten und nimmt eine Seite (Abfrage muss sortiert sein).</summary>
    public static IQueryable<T> TakePage<T>(this IQueryable<T> query, int page, int pageSize) =>
        query.Skip((page - 1) * pageSize).Take(pageSize);
}
