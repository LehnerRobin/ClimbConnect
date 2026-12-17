# Tasks

## 1. Vorher festhalten

- [x] 1.1 Seitenlänge der Gebietsseite 41 bei 375 px und 1366 px messen, Screenshots (Handy + PC) – Werte und Bilder für den PR

## 2. Reiter-Zustand (#502)

- [x] 2.1 Reiter aus `?tab=` lesen (unbekannt/fehlend → Übersicht), Wechsel per Router mit Verlaufseintrag, `uebersicht` ohne Parameter – Tests: `?tab=sessions` wählt Sessions, `?tab=xyz` wählt Übersicht, Klick setzt den Parameter
- [x] 2.2 `#sektoren` ohne `tab` öffnet „Routen“ und springt zu den Sektoren – Test; im Browser vom Link auf der Session-Seite geprüft

## 3. Reiter-Leiste und Inhalte (#502)

- [x] 3.1 Reiter-Leiste nach WAI-ARIA-Tabs-Muster (Pfeiltasten, `aria-selected`, `aria-controls`), am Handy sticky und wischbar – Tests: Pfeil rechts wechselt den Reiter, genau ein Tab `aria-selected="true"`
- [x] 3.2 Inhalte per `@switch` auf die vier Reiter verteilen (Übersicht, Routen, Sessions, Anreise) – Tests: jeder Reiter zeigt nur seinen Bereich (z. B. „Anreise“ zeigt Gebietsinfos, keine Routenliste)
- [x] 3.3 Übersicht: kompakte Sektorliste mit Routenanzahl und Link zu „Routen“ – Test: Link führt zu `?tab=routen`

## 4. Abschluss

- [x] 4.1 Messung wie 1.1 wiederholen, Vorher/Nachher (Länge + Screenshots Handy/PC) im PR; Zurück-Taste, Neuladen und geteilter Link im Browser geprüft; Tests grün (Backend + Frontend)

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #502 schließt über den PR
