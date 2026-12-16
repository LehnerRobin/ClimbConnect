# Tasks

## 1. Vorher festhalten

- [x] 1.1 Seitenhöhe von `/areas` (Ansicht „Liste“) bei 1366 px und 375 px mit den Live-Daten messen und Vorher-Screenshots (PC + Handy) aufnehmen – Werte und Bilder liegen für den PR bereit

## 2. Kompaktes Raster (#495)

- [x] 2.1 Raster auf `repeat(auto-fill, minmax(300px, 1fr))` umstellen, Foto ca. 160 px hoch, `area-card-offset` entfernen – bei 1366 px 3 Karten pro Reihe, bei 768 px 2, bei 375 px 1 ohne waagrechtes Scrollen (im Browser geprüft)
- [x] 2.2 Kompakte Karte: Name, Ort, Ø-Grad bzw. „noch keine Routen“, „N Routen“ (Summe der Gradbereiche), Routen je Gradbereich, Leute heute/jetzt dort, Sperre, Favoriten-Herz; Beschreibung auf 2 Zeilen gekürzt; Termine-Chips zu einer Zeile zusammengefasst; Karten einer Reihe gleich hoch – Tests in `areas-page.component.spec.ts` für Routenzahl und „noch keine Routen“ grün

## 3. Platzhalter statt Ersatzfoto (#495)

- [x] 3.1 Gebiete ohne `imageUrl` zeigen in der Liste eine ruhige Fläche mit Berg-Symbol statt `areaFallbackPhoto`; Startseite/Gebietsseite unverändert – Test: Gebiet ohne Foto rendert Platzhalter und kein `<img>`, Gebiet mit Foto rendert `<img>`
- [x] 3.2 Foto, das nicht lädt, wird in der Liste ebenfalls durch den Platzhalter ersetzt – Test: `error`-Event am Bild führt zum Platzhalter

## 4. Abschluss

- [x] 4.1 Seitenhöhe wie in 1.1 erneut messen (mindestens 70 % kürzer bei 1366 px), Nachher-Screenshots aufnehmen, Vorher/Nachher in den PR; Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC, Tablet und Handybreite)

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #495 schließt über den PR
