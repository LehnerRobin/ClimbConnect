# Design

## Context

- Die Liste steckt komplett in `features/areas/areas-page.component.*`. Das Raster `.areas-grid` hat heute 2 Spalten, `.area-image` ist 440 px hoch (320 px unter 900 px Breite), jede zweite Karte hat `area-card-offset` (90 px Versatz).
- Bilder kommen aus `areaImage(area)` in `shared/design-utils.ts`: eigenes `imageUrl` oder ein Ersatzfoto aus 4 Platzhaltern (`areaFallbackPhoto(id)`). Dieselbe Funktion nutzen Startseite, Gebietsseite, Session-Seite und Admin – die bleiben unverändert (siehe proposal.md).
- Alle Daten für die kompakte Karte liefert `GET /api/areas` schon: `averageGrade`, `gradeGroups` (Anzahl je Gradbereich), `todayVisitors`, `nowVisitors`, `isClosed`, `todayAppointments`, `nextWeekVisitors`.

## Goals / Non-Goals

**Goals:**
- Karten gleicher Höhe, die sich in Reihen sauber ausrichten
- Nur Design-Tokens aus `styles.css`/`design.css` verwenden (Spec `design-system`), keine neuen Farben

**Non-Goals:**
- Keine Änderung an `areaImage()` selbst – andere Seiten sollen ihre Ersatzfotos behalten
- Keine Virtualisierung/Pagination der Liste (53 Gebiete sind bei kompakten Karten unkritisch)

## Decisions

**1. CSS-Grid mit `auto-fill` statt fester Breakpoints**
`grid-template-columns: repeat(auto-fill, minmax(300px, 1fr))` ergibt im Seiten-Container (max. ca. 1200 px) automatisch 3 Spalten am PC, 2 am Tablet und 1 am Handy.
*Alternative:* feste Media-Queries je Spaltenzahl – mehr CSS, bricht bei Zwischenbreiten leichter.

**2. Platzhalter als eigenes Element im Template, nicht als Bild**
Die Liste zeigt das `<img>` nur, wenn `imageUrl` gesetzt ist und noch nicht fehlgeschlagen ist; sonst ein `<div class="area-placeholder">` mit Berg-SVG auf ruhiger Fläche (`--paper-*`/`--ink-*`-Tokens, Farbton leicht je `area.id` variiert, damit die Fläche nicht monoton wirkt). Fehlgeschlagene Bilder merkt sich die Komponente in einem `Set<number>` (Signal), das der `(error)`-Handler füllt.
*Alternative:* ein generiertes SVG-Bild als `src` – braucht eine data-URL-Fabrik und ist schwerer zu testen. *Alternative:* Initialen statt Berg – bei vielen ähnlichen Namen („Steinbruch …“) wenig unterscheidbar.

**3. Routenzahl im Frontend berechnen**
`routeCount(area)` = Summe von `gradeGroups[].count` (kleine Methode in der Komponente bzw. `shared/grade-groups.ts`). Kein neues API-Feld nötig.

**4. Gleich hohe Karten**
Beschreibung mit `-webkit-line-clamp: 2`, Footer per `margin-top: auto` an den unteren Rand, die zwei Chips „Termine heute“ / „nächste 7 Tage“ werden eine einzige kurze Textzeile. `area-card-offset` entfällt.

**5. Länge messbar machen**
Vor der Umsetzung wird die Seitenhöhe von `/areas` bei 1366 px mit den Live-Daten gemessen (Ausgangswert ca. 24.600 px) und nach der Umsetzung erneut; beide Werte und Screenshots kommen in den PR.

## Risks / Trade-offs

- [Konflikte mit `design-aufraeumen` (Robin) in `areas-page.component.html`] → Änderungen klein halten, Eyebrow-Zeilen nicht anfassen; wer zuerst mergt, der andere zieht `main` nach.
- [Weniger Bildwirkung als die Magazin-Karten] → Gebiete mit eigenem Foto zeigen es weiterhin; mehr echte Fotos kommen mit Robins Fotos der Gebiete.
- [Bestehende Tests erwarten evtl. Bild/Chips] → `areas-page.component.spec.ts` wird angepasst und um Tests für Platzhalter und Routenzahl ergänzt.
