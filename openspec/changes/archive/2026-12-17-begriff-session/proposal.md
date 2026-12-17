# Proposal

## Why

Für dieselbe Sache – eine Kletterverabredung in einem Gebiet – benutzt die App zwei Wörter: Das Menü und die Startseite sagen **„Sessions“**, die Seite selbst „Alle Termine“, die Gebietsseite „Kommende Termine“, Knöpfe „Session planen“, Meldungen „Termin bearbeiten“ oder „Keine Termine für diesen Filter“. Besucher:innen müssen raten, ob das dasselbe ist (Issue #499). Gezählt: rund 70 sichtbare „Termin“-Stellen in 15 Templates und 27 Texte in 9 TypeScript-Dateien.

## What Changes

- Der **sichtbare Begriff ist überall „Session“ / „Sessions“** – passend zu Menü und Startseite. Artikel und Grammatik werden angepasst („die Session“, „keine Sessions“, „deine Sessions“).
- Betrifft alle sichtbaren Frontend-Texte: Überschriften, Knöpfe, Meldungen, leere Zustände, Vorlesetexte (`aria-label`), Kalender-Export (`.ics`-Text), Admin-Bereich, Datenschutzerklärung und Impressum.
- **Code-Namen bleiben gleich:** `Appointment`, `/appointments`, API-Felder, Datenbank.

**Nicht Teil dieser Änderung:**
- **Fehlermeldungen aus dem Backend** (ca. 7 Texte wie „Termin ist bereits voll“, „Der Termin darf nicht in der Vergangenheit liegen“) – die erscheinen zwar in der App, liegen aber im Backend-Bereich des Teams. Vorschlag: im selben Zug durch das Backend-Team anpassen (eigenes Issue), damit keine gemischten Meldungen bleiben.
- Keine Umbenennung von Adressen (`/appointments` bleibt), Klassen oder Datenbankspalten
- Kommentare im Code bleiben, wie sie sind

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `sessions`: neue Anforderung, dass die App für Kletterverabredungen sichtbar nur den Begriff „Session“ verwendet

## Impact

- Frontend: Templates und Texte in `features/appointments/*`, `features/areas/area-detail*`, `features/areas/areas-page*`, `features/home/*`, `user-profile/*`, `admin/*` (Termine, Moderation), `features/pinnwand/*`, `features/legal/*`, `shared/calendar-ics.ts`; 6 Spec-Dateien mit erwarteten Texten werden angepasst
- Keine Backend-Änderung in diesem Change, keine neuen Abhängigkeiten
- Überschneidung: `design-aufraeumen` (#455) entfernt Eyebrows in vielen derselben Templates, #516/#517/#519 ändern einzelne dieser Dateien – kleine Konflikte möglich; diesen Change am besten **als letzten** der Reihe umsetzen
- Issue: #499
