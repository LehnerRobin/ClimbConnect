# Proposal

## Why

Auf der Sessions-Seite sieht man alle Sessions aller Gebiete. Wer nur in ein paar Gebieten klettert, muss sich durch viele Sessions scrollen, die ihn nicht interessieren. Lieblingsgebiete gibt es schon (Herz, im Konto gespeichert, #181) – auf der Sessions-Seite werden sie aber nicht genutzt (Issue #608).

## What Changes

- Neben der Gebietsauswahl steht für angemeldete User ein Knopf **„Favoriten“** mit Herz.
- Ist er an, zeigen **Liste und Kalender nur Sessions in Lieblingsgebieten**. Die Farbstufen im Kalender zählen dann nur diese Sessions.
- Die **Gebietsauswahl** bietet dann nur die Lieblingsgebiete an. Ist gerade ein Gebiet gewählt, das kein Favorit ist, wird die Auswahl zurückgesetzt.
- **Noch keine Lieblingsgebiete:** Hinweis mit Link „Gebiete ansehen“ und „Alle Sessions anzeigen“.
- Leere Liste mit Filter: „In diesem Monat gibt es keine Sessions in deinen Lieblingsgebieten.“
- Nicht angemeldet: kein Knopf, Seite wie bisher.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung – genutzt werden `GET /api/appointments?from=&to=` und `GET /api/favorites/areas`
- Der Filter wird nicht gespeichert; beim nächsten Besuch ist er wieder aus
- Keine Änderung an Herz, Favoriten-Service oder Gebietsliste

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `sessions`: neue Anforderung, auf der Sessions-Seite nur Sessions in Lieblingsgebieten anzuzeigen

## Impact

- Frontend: `appointments-page.component.{ts,html,css}` und deren Spec; Mock für `FavoritesService` in `session-planen.spec.ts`, `lade-platzhalter.spec.ts`, `leere-zustaende.spec.ts`
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Issue: #608
