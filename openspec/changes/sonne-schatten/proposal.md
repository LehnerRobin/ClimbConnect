## Why

Ob eine Wand in der Sonne oder im Schatten liegt, entscheidet beim Klettern oft über den Tag: im Sommer sucht man Schatten, im Herbst Sonne. Bisher gibt es nur einen freien Text „Ausrichtung“ pro Gebiet (#349), z. B. „Süd – Sonne ab Mittag“, und der ist weder genau noch für einzelne Sektoren. Aus der Himmelsrichtung einer Wand, den Koordinaten des Gebiets und dem Datum lässt sich mit der Sonnenstands-Formel berechnen, **von wann bis wann die Sonne auf die Wand scheint**, ganz ohne externen Dienst.

Issue: #323 (User Story), Tasks #405–#407.

## What Changes

- Sektor bekommt ein optionales Feld **Ausrichtung** in Grad (0–359, 0 = Nord, 90 = Ost, 180 = Süd, 270 = West): die Richtung, in die die Wand schaut.
- Neuer Service **Sonnenstand** im Backend: berechnet für Koordinaten, Ausrichtung und Datum die Zeiträume (österreichische Zeit), in denen die Sonne auf die Wand scheint.
- `GET /api/sectors/{id}/sun?date=JJJJ-MM-TT` (Standard: heute): Sonnenzeiten für diesen Tag sowie zum Vergleich für den 21. Juni und den 21. Dezember.
- Sektor-Ansicht: „☀ ca. 12:30–19:00 heute“, darunter klein Sommer/Winter. Dazu immer der Hinweis **„berechnet, ohne Berge und Bäume“**.
- Admin-Formular für Sektoren: Feld Ausrichtung mit Auswahl der Himmelsrichtungen (N, NO, O, …) und optional genauer Gradzahl.
- `topo.json` (#313): optionales `sector.orientation`, das Import-Skript übernimmt es.

**Nicht Teil der Änderung:**
- Keine Berücksichtigung von Bergen, Bäumen oder Nachbarwänden (Gelände-Schatten), deshalb immer „ca.“ und der Hinweis
- Keine Neigung (Überhang/Platte); gerechnet wird mit einer senkrechten Wand
- Kein Filter „Schatten am Nachmittag“ in der Gebietsliste (mögliche eigene Story danach)
- Keine Bewölkung oder Wettervorhersage (dafür gibt es die Wetter-Ampel)
- Das bestehende Text-Feld „Ausrichtung“ am Gebiet bleibt unverändert

## Capabilities

### New Capabilities
(keine)

### Modified Capabilities
- `gebiete-routen`: neue Anforderung „Sonnenzeiten pro Sektor“.

## Impact

- Backend: `Models/Sector.cs` + Migration, neue `Services/SunExposure.cs`, Sektor-Endpunkte, Tests
- Frontend: Sektor-Model, Sektor-Ansicht im Gebiet, Admin-Sektorformular, Tests
- Tools: `import_topo.py`, `beispiel/topo.json`, README
