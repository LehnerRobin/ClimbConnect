# Proposal

## Why

Auf der Gebietsseite füllt die Beschreibung im Kopfbereich am Handy den ganzen ersten Bildschirm: Bei „Steinbruch Dörnbach“ sind es 472 Zeichen, 13 Zeilen bzw. 363 px; der Kopfbereich endet bei 375 × 812 px erst bei 1055 px. Wetter, Sektoren und Routen beginnen dadurch erst nach zweimal Wischen (Issue #503).

## What Changes

- Am Handy (bis 600 px Breite) zeigt die Gebietsbeschreibung im Kopfbereich nur die **ersten 3 Zeilen**, abgeschnitten mit „…“.
- Darunter ein Knopf **„mehr lesen ▾“**; ein Klick zeigt den ganzen Text, der Knopf heißt dann **„weniger ▴“**.
- Der Knopf erscheint **nur, wenn der Text wirklich abgeschnitten ist** – kurze Beschreibungen sehen aus wie bisher.
- Barrierefrei: echter Knopf, der „eingeklappt“/„ausgeklappt“ ansagt.
- Am PC bleibt die Beschreibung unverändert.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung, Beschreibungstexte bleiben gleich
- Sektor-Beschreibungen und andere Seiten (Route, Session) bleiben unverändert
- Höhe des Kopfbereichs, Kopffoto und Eyebrows – das ändert Robin in `design-aufraeumen`
- Keine Aufteilung der Gebietsseite in Reiter (eigenes Issue #502)

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `gebiete-routen`: neue Anforderung, dass die Gebietsbeschreibung am Handy eingeklappt startet und aufgeklappt werden kann

## Impact

- Frontend: `features/areas/area-detail.component.html/.css/.ts` (+ Spec)
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Gleiche Datei wie `design-aufraeumen` (#455), aber andere Zeilen (Beschreibung statt Eyebrow) – Konflikt höchstens klein
- Issue: #503
