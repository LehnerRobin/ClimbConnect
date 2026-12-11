## 1. Backend (#403)

- [x] 1.1 `Area.DevelopedBy` (max. 300) + Migration
- [x] 1.2 Gebiets-DTOs und `GET`/`POST`/`PUT /api/areas` um `developedBy` erweitern (leer → null)
- [x] 1.3 Tests: speichern, leeren, zu lang (400), nur Admin

## 2. Frontend (#404)

- [x] 2.1 Gebiets-Model um `developedBy` erweitern
- [x] 2.2 Admin-Formular: Feld „Erschlossen von“ mit Beispiel als Platzhalter
- [x] 2.3 Gebietsseite: „Erschlossen von: … – danke!“ klein unten, nur wenn vorhanden
- [x] 2.4 Komponenten-Tests

## 3. Import (#403)

- [x] 3.1 `import_topo.py`: `area.developedBy` beim Anlegen setzen, bei bestehendem Gebiet nur ergänzen
- [x] 3.2 `beispiel/topo.json` und `README.md` aktualisieren

## 4. Abschluss

- [x] 4.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft
