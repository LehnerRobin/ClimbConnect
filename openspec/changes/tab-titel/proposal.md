# Proposal

## Why

Jede Seite der App hat denselben Browser-Tab-Titel „ClimbConnect — Klettergebiete, Routen & Sessions in OÖ“ – auch Gebietsseite, Routenseite, Sessions und Logbuch. Wer mehrere Tabs offen hat, kann sie nicht unterscheiden, und Lesezeichen sowie Browser-Verlauf sehen alle gleich aus (Issue #506).

## What Changes

- **Eigener Titel für jede feste Seite** im Format „Seitenname · ClimbConnect“, z. B. „Klettergebiete · ClimbConnect“, „Sessions · ClimbConnect“, „Mein Logbuch · ClimbConnect“, „Anmelden · ClimbConnect“.
- **Detailseiten zeigen den Namen**, sobald die Daten geladen sind:
  - Gebiet: „Steinbruch Dörnbach · ClimbConnect“
  - Route: „Routenname (6a) · ClimbConnect“ – Grad in der Skala des Benutzers
  - Session: „Sessiontitel · ClimbConnect“
  - Öffentliches Profil: „Benutzername · ClimbConnect“
  - Bis die Daten da sind, steht ein allgemeiner Titel („Gebiet · ClimbConnect“ usw.).
- **Startseite** behält den langen Titel „ClimbConnect — Klettergebiete, Routen & Sessions in OÖ“.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung
- Keine eigene Sektor-Seite – Sektoren sind Teil der Gebietsseite, dort steht der Gebietsname im Titel
- Keine Meta-Beschreibungen, Open-Graph-Vorschauen oder sonstige SEO-Änderungen
- Keine neue Bibliothek

## Capabilities

### New Capabilities
- `seitentitel`: Browser-Tab-Titel der App – einheitliches Format, Titel fester Seiten und Namen auf Detailseiten

### Modified Capabilities
<!-- keine -->

## Impact

- Frontend: `app.routes.ts` (Titel je Route), neue `app/title.strategy.ts` + Registrierung in `app.config.ts`, Detailseiten `area-detail`, `route-detail`, `appointment-detail`, `public-profile` (Titel nach dem Laden setzen), Tests
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Issue: #506
