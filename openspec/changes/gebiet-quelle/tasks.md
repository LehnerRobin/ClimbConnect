## 1. Backend (#403)

- [ ] 1.1 `Area.Source` (max. 500) + Migration
- [ ] 1.2 Gebiets-DTOs und `GET`/`POST`/`PUT /api/areas` um `source` erweitern (leer → null)
- [ ] 1.3 Tests: speichern, leeren, zu lang (400), nur Admin

## 2. Frontend (#404)

- [ ] 2.1 Gebiets-Model um `source` erweitern
- [ ] 2.2 Admin-Formular: Feld „Quelle / Erschließer“ mit Beispiel als Platzhalter
- [ ] 2.3 Gebietsseite: „Quelle: …“ klein unten, nur wenn vorhanden
- [ ] 2.4 Komponenten-Tests

## 3. Import (#403)

- [ ] 3.1 `import_topo.py`: `area.source` beim Anlegen setzen, bei bestehendem Gebiet nur ergänzen
- [ ] 3.2 `beispiel/topo.json` und `README.md` aktualisieren

## 4. Abschluss

- [ ] 4.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft
