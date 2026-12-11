# Tasks

## 1. Backend: Kennzahlen-Endpoint (#415)

- [x] 1.1 Hilfsfunktion für 12 Monatsschlüssel (Wiener Zeit) mit Auffüllen auf 0 – geprüft durch Unit-Tests (Monat ohne Daten = 0, Jahreswechsel)
- [x] 1.2 `GET /api/admin/stats` mit Gesamtzahlen, Monatsreihen (Benutzer, Begehungen, Sessions inkl. archivierter, Teilnahmen), Top 5 Routen/Gebiete, offener Arbeit und Topo-Fortschritt, nur für Admin – geprüft durch Integrationstests (401/403/200, Zahlen stimmen nach Anlegen von Testdaten)
- [x] 1.3 Test, dass die Antwort keine Benutzernamen oder E-Mail-Adressen enthält – Integrationstest grün

## 2. Frontend: Reiter „Übersicht“ (#416)

- [ ] 2.1 `AdminService.getStats()` und Typen für die Antwort – geprüft durch Service-Test mit `HttpTestingController`
- [ ] 2.2 Komponente `admin-overview`: Kacheln (Gesamtzahlen, offene Arbeit mit Sprung zum Reiter), Balkendiagramme pro Monat, Top-Listen, Lade- und Fehlerzustand mit „Erneut versuchen“ – geprüft durch Komponententests
- [ ] 2.3 „Übersicht“ als erster Reiter (Gruppe „Inhalte“ davor oder eigene Gruppe) und Standard beim Öffnen von `/admin` – geprüft durch Test in `admin.component.spec.ts`
- [ ] 2.4 Handy-Ansicht (390 px) ohne seitliches Scrollen – im Browser geprüft

## 3. Abschluss

- [ ] 3.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC und Handybreite)

## Workflow follow-up

- Nach dem Merge: deployen, Change archivieren (schließt #414/#327)
