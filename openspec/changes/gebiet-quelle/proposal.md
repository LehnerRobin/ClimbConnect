## Why

Die Routeninfos in ClimbConnect stammen aus Kletterführern, von Erschließern oder aus eigenen Begehungen. Damit wir fair zitieren und rechtlich auf der sicheren Seite sind, soll bei jedem Gebiet sichtbar sein, **woher die Infos stammen und wer das Gebiet erschlossen hat**. Bisher gibt es dafür kein Feld. Das `source` in `topo.json` wird vom Import-Skript ignoriert.

Issue: #318 (User Story), Tasks #402–#404.

## What Changes

- Gebiet bekommt ein optionales Feld **Quelle** (`Source`, freier Text, max. 500 Zeichen), z. B. „Routeninfos nach Kletterführer XY, 3. Aufl.; Erschließung: Verein Z“.
- Admin-Formular für Gebiete: neues Feld „Quelle / Erschließer“.
- Gebietsseite: Quelle klein und unaufdringlich unten angezeigt („Quelle: …“). Ohne Quelle wird nichts angezeigt.
- Import-Skript `tools/topo/import_topo.py`: übernimmt `area.source` aus `topo.json` beim Anlegen eines Gebiets und ergänzt sie bei einem bestehenden Gebiet, wenn dort noch keine steht. Eine vorhandene Quelle wird nie überschrieben.

**Nicht Teil der Änderung:**
- Keine Quelle pro Sektor oder Route (bei Bedarf eigene Story)
- Keine Links oder Bilder in der Quelle, nur Text
- Keine Prüfung, ob die Quelle stimmt; die Verantwortung bleibt beim Admin
- Das bestehende `source` auf oberster Ebene in `topo.json` (Quelle des Topos) bleibt unverändert

## Capabilities

### New Capabilities
(keine)

### Modified Capabilities
- `gebiete-routen`: neue Anforderung „Quelle und Erschließer pro Gebiet“.

## Impact

- Backend: `Models/Area.cs` + Migration, Gebiets-DTOs und Endpunkte (`GET`/`POST`/`PUT /api/areas`), Tests
- Frontend: Gebiets-Model, Admin-Formular, Gebietsseite, Tests
- Tools: `tools/topo/import_topo.py`, `tools/topo/README.md`, Beispiel `beispiel/topo.json`
