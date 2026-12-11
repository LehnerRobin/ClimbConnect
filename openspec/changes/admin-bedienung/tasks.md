## 1. Rückmeldung beim Speichern (#462, Hoch)

- [ ] 1.1 Toast bei Erfolg und Fehler für Gebiete, Sektoren und Routen; Fehler zusätzlich über den Knöpfen
- [ ] 1.2 Knopf „Speichere …“ und während des Speicherns gesperrt
- [ ] 1.3 Geöffnetes Formular in den Blick scrollen, erstes Feld fokussieren
- [ ] 1.4 Tests

## 2. Gebietsübersicht (#463, Hoch)

- [x] 2.1 Backend `GET /api/admin/areas/overview` mit Zählern und `missing`, plus Tests (Admin, 403 für User)
- [x] 2.2 Frontend: Suche, Filter „nur unvollständige“, kompakte Zeilen mit Chips, Knöpfe ohne Seitwärts-Scrollen
- [x] 2.3 Tests

## 3. Auswahl merken (#464, Hoch)

- [ ] 3.1 `area`, `sector` und `edit` aus der Adresse lesen und schreiben, für alle Reiter
- [ ] 3.2 Sprünge „Sektoren →“, „Routen →“, „Topo →“
- [ ] 3.3 Gebietsauswahl mit Tipp-Suche
- [ ] 3.4 Tests

## 4. Bearbeiten von der Gebietsseite (#465, Hoch)

- [ ] 4.1 Knopf „Bearbeiten“ und Link „Sektor bearbeiten“, nur für Admins
- [ ] 4.2 Tests

## 5. Kopf, Reiter, Werkzeuge (#466, Mittel)

- [ ] 5.1 Schmaler Kopf, gruppierte und am Handy wischbare Reiter
- [ ] 5.2 Zähler für Feedback und Pinnwand
- [ ] 5.3 Bereich „Werkzeuge“ mit Backup und Beispieldaten entfernen
- [ ] 5.4 Tests

## 6. Gebietsformular (#467, Mittel)

- [ ] 6.1 `parseCoordinates` in `shared/` plus Tests (Testwerte aus design.md)
- [ ] 6.2 Abschnitte, Feld „Koordinaten einfügen“ mit Österreich-Warnung, Knöpfe sticky
- [ ] 6.3 Tests

## 7. Gebietsbild hochladen (#468, Mittel)

- [ ] 7.1 Upload-Knopf mit Vorschau und Entfernen; URL bleibt
- [ ] 7.2 Prüfen, dass PhotoCleanup Gebietsbilder nicht löscht, plus Test
- [ ] 7.3 Tests

## 8. Unbestätigte Konten (#469, Mittel)

- [ ] 8.1 Backend: `emailConfirmed` in der Admin-Benutzerliste; `POST /api/admin/users/{id}/resend-confirmation` (429, 409) plus Tests
- [ ] 8.2 Frontend: Markierung, Filter, Knopf, Tests

## 9. Abschluss

- [ ] 9.1 Admin-Bereich am Handy (390 px) und PC erneut durchtesten
- [ ] 9.2 Change archivieren (closes #456)
