# Tasks

## 1. Hauptseiten (#499)

- [x] 1.1 Sessions-Seite, Session-Detail und Session-Formular: alle sichtbaren „Termin“-Texte (Template + `.ts`-Meldungen) auf „Session“ mit korrekter Grammatik – Specs angepasst, Test: Sessions-Seite enthält „Sessions“ und kein „Termin“
- [x] 1.2 Gebietsseite, Gebietsliste, Startseite – Test: Gebietsseite zeigt „Kommende Sessions“, kein „Termin“
- [x] 1.3 Profil/Logbuch und Pinnwand (inkl. Melden-Dialog) – betroffene Specs angepasst und grün

## 2. Übrige Stellen (#499)

- [x] 2.1 Admin-Bereich (Sessions-Verwaltung, Moderation) – im Browser geprüft
  - Live geprüft und bestätigt (Mohamed, 17.12.2026)
- [x] 2.2 Kalender-Export (`shared/calendar-ics.ts`) – Test in `calendar-ics.spec.ts`: Eintrag verwendet „Session“
- [x] 2.3 Datenschutz und Impressum: Begriff ersetzen, Aussagen unverändert – geänderte Sätze im PR aufgelistet

## 3. Abschluss

- [x] 3.1 `grep -ri "termin" frontend/src/app --include=*.html` ohne Treffer außerhalb von Kommentaren; Folge-Issue für Backend-Fehlermeldungen angelegt; Tests grün (Backend + Frontend) und lokal im Browser geprüft

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #499 schließt über den PR
