# Proposal

## Why

Auf der Sessions-Seite kann man heute keine Session planen: Es gibt nur – und nur wenn im Monat keine Termine sind – den Link „Gebiet wählen und Session planen“, der zur Gebietsliste führt. Von dort muss man ein Gebiet öffnen und erst auf der Gebietsseite die Session anlegen. Das ist ein Umweg über mehrere Seiten, obwohl man auf der Sessions-Seite oft schon weiß, an welchem Tag man klettern will (Issue #504).

## What Changes

- Auf der Sessions-Seite steht oben immer ein Knopf **„+ Session planen“**.
- Er öffnet das bestehende Session-Formular **mit einem Feld „Gebiet“ mit Tipp-Suche**, weil noch kein Gebiet feststeht. Ohne gewähltes Gebiet lässt sich nicht speichern.
- Ist im Kalender ein Tag gewählt, wird **dieses Datum im Formular vorausgefüllt**. Ein vergangenes oder ungültiges Datum wird ignoriert (dann wie bisher: heute).
- „← Zurück“ führt in diesem Fall zur Sessions-Seite; nach dem Speichern landet man wie bisher auf der neuen Session.
- **Nicht angemeldet:** statt des Knopfs ein Link „Anmelden, um eine Session zu planen“ zur Anmeldeseite.
- Der Link im leeren Zustand („keine Termine“) führt ebenfalls direkt zum Formular statt zur Gebietsliste.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung – das Anlegen nutzt denselben Endpunkt wie bisher
- Der bisherige Weg über die Gebietsseite bleibt unverändert (Gebiet fest, ohne Auswahlfeld)
- Keine Rückkehr zum Formular nach dem Anmelden (die Anmeldeseite merkt sich die Herkunft bisher nicht) – ggf. eigenes Issue
- Keine Änderung an Bearbeiten, Beitreten oder Austreten

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `sessions`: neue Anforderung, eine Session direkt von der Sessions-Seite mit Gebietsauswahl und vorausgefülltem Kalendertag zu planen

## Impact

- Frontend: `app.routes.ts` (neue Route `appointments/new`), `features/appointments/appointments-page.component.*`, `features/appointments/appointment-form.component.*`; Wiederverwendung von `shared/area-picker.component.ts`; Tests
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Issue: #504
