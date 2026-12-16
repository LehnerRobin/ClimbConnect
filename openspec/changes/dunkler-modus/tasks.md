# Tasks

## 1. Phase A – Farben auf Tokens (#508, eigener PR)

- [ ] 1.1 Fehlende Tokens ergänzen (z. B. Rahmen-Grau `#CFC9BD`, dunkles Rost `#8A3417`), Liste „fester Wert → Token“ im PR – heller Modus unverändert
- [ ] 1.2 Feste Farben in Startseite, Gebietsliste, Gebietsseite, Explorer, Menü auf Tokens umstellen (Foto-Abdunklungen ausgenommen) – Vorher/Nachher-Screenshots gleich; `grep` zeigt in diesen Dateien keine festen Hex-Werte mehr
- [ ] 1.3 Übrige Komponenten (Sessions, Logbuch, Admin, Moderation, Formulare) umstellen – Vorher/Nachher-Screenshots gleich; Tests grün

## 2. Phase B – Dunkler Modus (#508, eigener PR)

- [ ] 2.1 Dunkle Token-Werte über `[data-theme="dark"]` und `prefers-color-scheme`, `color-scheme: light dark` – Kontrast-Test: Text-Tokens im dunklen Modus ≥ 4,5 : 1
- [ ] 2.2 `theme.service.ts` (Hell/Dunkel/System, `localStorage`) und Inline-Skript in `index.html` gegen Aufblitzen – Tests: Wahl wird gespeichert und angewendet, „System“ folgt der Media-Query
- [ ] 2.3 Umschalter „Darstellung“ im Benutzermenü und im Footer für Gäste – Tests: Auswahl ruft den Dienst auf, aktuelle Wahl ist markiert
- [ ] 2.4 Sonderfälle: Chart.js-Farben aus Tokens + Neuzeichnen bei Wechsel, Leaflet-Bedienelemente/Pins, Wetter- und Topo-Farben – im Browser in beiden Modi geprüft

## 3. Abschluss

- [ ] 3.1 Screenshots hell/dunkel (Startseite, Gebietsliste, Gebietsseite, Sessions, Logbuch; PC + Handy) im PR; Kontrast-Messung im dunklen Modus; Tests grün (Backend + Frontend) und lokal im Browser geprüft

## Workflow follow-up

- Umsetzung erst nach den übrigen offenen Changes (#455, #495, #497, #499, #502, #503, #505, #507), sinnvollerweise nach dem Sprint
- Nach dem Merge beider PRs: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #508 schließt über den zweiten PR
