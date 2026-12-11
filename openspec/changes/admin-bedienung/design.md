## Context

Der Admin-Bereich ist eine große Komponente (`admin.component.*`, rund 1300 Zeilen) mit 9 Reitern. Gebiete, Sektoren und Routen werden in Inline-Formularen bearbeitet. Reports, Pinnwand, Feedback, Termine, Benutzer und Topos sind eigene Unterkomponenten. Es gibt schon:
- `NotificationService` (Toasts),
- `POST /api/upload` (Fotos),
- `POST /api/auth/resend-confirmation` (öffentlich, neutral),
- `GET /api/routes/styles`.

## Goals / Non-Goals

**Ziele**
- Jede Aktion gibt sichtbar Rückmeldung.
- Gebiet und Sektor wählt man einmal.
- Man sieht, was an einem Gebiet fehlt.
- Weniger Scrollen.
- Am Handy (390 px) gibt es kein seitliches Scrollen.

**Nicht-Ziele**
- Kein Umbau in viele Unterseiten oder Routen.
- Kein neues UI-Framework.

## Decisions

1. **Auswahl in der Adresse statt in einem Service.** `?tab=…&area=…&sector=…&edit=…` werden beim Öffnen gelesen und bei jeder Änderung mit `router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true })` geschrieben.
   - Vorteil: Neu laden, Lesezeichen und der Sprung von der Gebietsseite (#465) funktionieren ohne Extra-Logik.
   - `replaceUrl` verhindert, dass der Zurück-Knopf durch jede Auswahl einzeln geht.
2. **Eigener Endpunkt für die Gebietsübersicht.** `GET /api/admin/areas/overview` liefert pro Gebiet:
   - id, name, location,
   - sectorCount, routeCount,
   - `missing`: Liste aus `"coordinates"`, `"sectors"`, `"approach"`, `"developedBy"`, `"image"`.

   Die öffentliche Liste `GET /api/areas` bleibt unverändert, mit Paging und ohne Admin-Infos. Rund 53 Gebiete passen ohne Paging in eine Antwort. Gesucht und gefiltert wird im Frontend.
3. **Toast plus Fehler am Formular.** Erfolg kommt nur als Toast. Ein Fehler erscheint als Toast und zusätzlich als Text über den Knöpfen, weil er dort behoben wird. Die bisherigen Meldungen oben entfallen für Gebiete, Sektoren und Routen.
4. **Koordinaten einfügen:** Die Funktion `parseCoordinates(text)` in `shared/` akzeptiert:
   - `47.8634, 13.8392`, `47.8634 13.8392`, `47,8634; 13,8392` (Komma als Dezimalzeichen nur zusammen mit `;`)
   - Liefert `{lat, lon}` oder null.
   - „In Österreich“ heißt grob Breite 46.3–49.1 und Länge 9.5–17.2. Außerhalb davon gibt es nur eine Warnung, keine Sperre, weil die Steinwandklamm an der Grenze liegt.
5. **Erneut senden für Admins:** `POST /api/admin/users/{id}/resend-confirmation` (Policy Admin).
   - Gleiche Logik wie die öffentliche Funktion, inklusive 2-Minuten-Sperre: 429 mit Meldung, wenn gerade erst gesendet wurde.
   - 409, wenn schon bestätigt.
   - Die Antwort enthält keine Adresse.
6. **Gefährliche Aktionen:** „Beispieldaten entfernen“ zieht in „Werkzeuge“ am Seitenende. Die vorhandene Vorschau mit Bestätigung bleibt.
7. **Reiter:** Es bleibt eine Zeile mit Gruppen-Trennern, die am Handy mit `overflow-x: auto` wischbar ist. Die Zähler kommen aus den vorhandenen Endpunkten (`/api/feedback`, `/api/moderation/cases`) und werden beim Öffnen einmal geladen.

## Risks / Trade-offs

- **Große Komponente:** Änderungen können sich gegenseitig stören. Deshalb kommt jede Story als eigener PR mit Tests. Logik wie Parsen und „was fehlt“ steht in kleinen Funktionen in `shared/`.
- **Upload:** Gebietsbilder landen im selben Upload-Speicher wie Kommentarfotos. Die vorhandene Aufräum-Logik (PhotoCleanup) darf sie nicht löschen. Das wird beim Umsetzen geprüft und getestet.

## Testwerte

- `parseCoordinates("47.8634, 13.8392")` ergibt `{lat: 47.8634, lon: 13.8392}`.
- `parseCoordinates("47,8634; 13,8392")` liefert dasselbe.
- `parseCoordinates("Sandwand")` ergibt null.
- Ein Gebiet ohne Koordinaten und ohne Sektoren hat `missing` mit `coordinates` und `sectors`.
