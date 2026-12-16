# Tasks

## 1. Vorher festhalten

- [ ] 1.1 Screenshots (PC + Handy) von Startseite, Gebietsliste, Gebietsseite 41 und Sessions-Seite mit den aktuellen Live-Daten – Bilder für den PR

## 2. Nullwerte ausblenden (#497)

- [ ] 2.1 Startseite: Gebiets-Chips „N heute“ nur bei N > 0; „Die Community in Zahlen“ nur Werte > 0, Abschnitt entfällt bei allen 0 – Tests: 0 Routen nicht sichtbar, 3 User sichtbar
- [ ] 2.2 Gebietsliste: Kopf-Chips (Besucher/Sessions heute, nächste 7 Tage) und Karten-Chips nur bei > 0 – Test: Gebiet mit 0 zeigt keinen Chip, mit 3 zeigt „3 heute“
- [ ] 2.3 Gebietsseite: Kopf-Chip „N Sessions“ nur bei N > 0, „noch keine Routen“ → „Routen folgen“ – Test

## 3. Leere Zustände mit Aktion (#497)

- [ ] 3.1 Baustein `shared/empty-state.component.ts` (Symbol, Text, optionaler Knopf) – Tests: mit und ohne Knopf
- [ ] 3.2 Einsetzen: Startbild („Noch keine Session geplant“ + „Erste Session planen“), Gebietsseite ohne Sessions, Sessions-Seite und Gebietsliste ohne Treffer – Tests: Knopf mit richtigem Ziel; Gast sieht Anmelde-Link

## 4. Abschluss

- [ ] 4.1 Nachher-Screenshots wie 1.1, Vorher/Nachher im PR; Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC + Handy)

## Workflow follow-up

- Nach Umsetzung von #504: Knopf-Ziel im Startbild auf `/appointments/new` umstellen, falls noch nicht geschehen
- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #497 schließt über den PR
