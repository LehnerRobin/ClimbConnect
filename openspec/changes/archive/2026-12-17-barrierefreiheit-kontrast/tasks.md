# Tasks

## 1. Vorher festhalten

- [x] 1.1 Lighthouse „Barrierefreiheit“ für Startseite und Gebietsseite 41 sowie Browser-Skript (Texte < 12 px, Texte < 4,5 : 1) messen, Screenshots aufnehmen – Werte für den PR notiert
  - Hinweis: Lighthouse-Vorher-Wert nicht erhoben (Änderung war beim Messen schon live); Vorher-Stand aus dem Browser-Skript im PR #573 (47 Schriften < 12 px, oranger Text < 4,5 : 1)

## 2. Kontrast (#505)

- [x] 2.1 Token `--cc-accent-text` (= `--amber-700`) in `styles.css`, globale Link-Farbe darauf umstellen – Test: Kontrast des Tokens zu den drei Papier-Tönen ≥ 4,5 : 1
- [x] 2.2 Komponenten mit oranger Schrift auf hellem Grund (u. a. `menu.component.css`) auf das Token umstellen, auf dunklem Grund unverändert – Browser-Skript zeigt auf den 4 Seiten keinen orangen Text unter 4,5 : 1

## 3. Schriftgröße (#505)

- [x] 3.1 Wetter-Kasten: alle Schriften mindestens 12 px, Temperatur hervorgehoben – Test: schmaler Container ohne Text < 12 px; im Browser bei 375 px und 320 px ohne Überlauf
- [x] 3.2 Wochentage im Monatskalender und übrige gefundene Texte < 12 px auf 12 px – Browser-Skript zeigt auf den 4 Seiten keinen Text < 12 px (außer Footer „bald“, entfällt mit #501)

## 4. Abschluss

- [x] 4.1 Messung wie 1.1 wiederholen, Vorher/Nachher (Lighthouse-Werte, Screenshots) in den PR; Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC + Handy)

- Ergebnis live (17.12.2026, Lighthouse 13.6, Mobil): Startseite **96**, Gebiet 41 **97**; Rest-Befund „1,6 mm“ im Wetter-Kasten behoben (Wetter-Kontrast-PR), übrige Befunde sind die Footer-„BALD“-Platzhalter → entfallen mit #501 (zurückgestellt)

## Workflow follow-up

- Nach dem Merge von #512: Kontrast der weißen Zahlen auf den Explorer-Markern als eigenen kleinen Fix nachziehen
- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #505 schließt über den PR
