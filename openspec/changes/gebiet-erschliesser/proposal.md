## Why

Erschließer:innen – Einzelpersonen oder Vereine – investieren viel Zeit und Geld, damit Routen geklettert werden können (Haken, Umlenker, Sanierung). In der Kletterszene ist es üblich und gern gesehen, sie zu nennen. ClimbConnect zeigt bisher nirgends, wer ein Gebiet erschlossen hat bzw. betreut.

Issue: #318 (User Story), Tasks #402–#404.

**Teamentscheidung (11.12.2026):** Angegeben werden nur die Erschließer – **keine Kletterführer als Quelle**. Fotos, Linien-Zeichnungen und Texte erstellt das Team selbst; eine Quellenangabe wäre rechtlich keine Absicherung (siehe design).

## What Changes

- Gebiet bekommt ein optionales Feld **Erschließer** (`DevelopedBy`, freier Text, max. 300 Zeichen), z. B. „Alpenverein Linz, Sanierung 2019: Max Muster“.
- Admin-Formular für Gebiete: neues Feld „Erschlossen von“.
- Gebietsseite: klein unten „Erschlossen von: … – danke!“. Ohne Eintrag wird nichts angezeigt.
- Import-Skript `tools/topo/import_topo.py`: übernimmt `area.developedBy` aus `topo.json` beim Anlegen eines Gebiets und ergänzt es bei einem bestehenden Gebiet nur, wenn dort noch nichts steht.

**Nicht Teil der Änderung:**
- Keine Kletterführer oder sonstigen Quellen als Angabe
- Kein Erschließer pro Sektor oder Route (bei Bedarf eigene Story)
- Keine Links, Kontaktdaten oder Spendenhinweise
- Das bestehende `source` auf oberster Ebene in `topo.json` bleibt unverändert und wird weiterhin nicht angezeigt

## Capabilities

### New Capabilities
(keine)

### Modified Capabilities
- `gebiete-routen`: neue Anforderung „Erschließer pro Gebiet“.

## Impact

- Backend: `Models/Area.cs` + Migration, Gebiets-DTOs und Endpunkte (`GET`/`POST`/`PUT /api/areas`), Tests
- Frontend: Gebiets-Model, Admin-Formular, Gebietsseite, Tests
- Tools: `tools/topo/import_topo.py`, `tools/topo/README.md`, Beispiel `beispiel/topo.json`
