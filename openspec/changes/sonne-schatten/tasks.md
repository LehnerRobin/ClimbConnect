## 1. Backend (#406)

- [x] 1.1 `Sector.OrientationDegrees` (0–359, optional) + Migration, Sektor-DTOs/Endpunkte
- [x] 1.2 `Services/SunExposure.cs`: Sonnenstand (NOAA), Zeiträume mit Sonne auf der Wand in 5-Minuten-Schritten, österreichische Zeit
- [x] 1.3 `GET /api/sectors/{id}/sun?date=` mit heute/Sommer/Winter
- [x] 1.4 Unit-Tests mit Testwerten Linz (siehe design) + Endpunkt-Tests (ohne Ausrichtung, ohne Koordinaten, ungültige Werte)

## 2. Frontend (#407)

- [x] 2.1 Sektor-Model + Service für Sonnenzeiten
- [x] 2.2 Sektor-Ansicht: „☀ ca. …“ heute, Sommer/Winter klein, Hinweis
- [x] 2.3 Admin-Sektorformular: Himmelsrichtung + optionale Gradzahl
- [x] 2.4 Komponenten-Tests

## 3. Import (#406)

- [x] 3.1 `import_topo.py`: `sector.orientation` übernehmen; Beispiel und README

## 4. Abschluss

- [x] 4.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft
