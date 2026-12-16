# Tasks

## 1. Vorher festhalten

- [x] 1.1 Vorher-Screenshots (390 × 844 und 1440 px) von Gebiete, Gebietsseite, Routenseite, Sessions, Profil und Login aufnehmen und Kopfhöhe bei 390 × 844 messen – Dateien unter `docs/design/vorher-nachher/` (Profil ausgelassen: braucht Login; Messwerte im PR)

## 2. Umsetzung (#455)

- [x] 2.1 Eyebrow-Stil ruhiger (Laufweite) in `design.css` – im Browser geprüft
- [x] 2.2 Eyebrows über Abschnitts-Überschriften auf allen Unterseiten entfernen (höchstens eine im Kopfbereich), wichtige Infos in Überschrift/Untertitel übernehmen – `grep cc-eyebrow` zeigt pro Unterseite höchstens einen Treffer im Kopf; betroffene Tests angepasst
- [x] 2.3 `.cc-hand` aus `design.css` und den 6 Templates entfernen – `grep cc-hand` ohne Treffer
- [x] 2.4 Kopfbereich am Handy niedriger (`page-band.component.css`, inkl. `band-tall`) – bei 390 × 844 höchstens 380 px auf der Seite „Gebiete“, Login-Formular ohne Scrollen sichtbar, PC-Höhe unverändert

## 3. Abschluss

- [x] 3.1 Nachher-Screenshots wie in 1.1 und Vergleich im PR; Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC und Handybreite)

## Workflow follow-up

- Nach dem Merge: deployen, Change archivieren (schließt #454/#453)
