# Tasks

## 1. Formular ohne festes Gebiet (#504)

- [ ] 1.1 Route `appointments/new` (geschützt, vor `appointments/:id`) auf `AppointmentFormComponent` – Test/Browser: `/appointments/new` öffnet das Formular, `/appointments/5` weiterhin die Session
- [ ] 1.2 Ohne Gebiet im Pfad: Gebiete laden, `app-area-picker` als erstes Feld, Auswahl setzt das Gebiet, Speichern ohne Gebiet meldet „Bitte wähle ein Gebiet.“, Zurück-Link zu `/appointments` – Tests: Feld nur ohne Gebiet im Pfad, Speichern ohne Gebiet ruft den Service nicht auf, mit Gebiet ruft er `createAppointment` mit der gewählten ID auf
- [ ] 1.3 Datum aus `?datum=yyyy-MM-dd` vorausfüllen, nur gültig und ab heute – Tests: zukünftiges Datum übernommen, vergangenes/ungültiges ergibt heute

## 2. Sessions-Seite (#504)

- [ ] 2.1 Knopf „+ Session planen“ oben, mit `datum` des gewählten Kalendertags; Link im leeren Zustand auf dasselbe Ziel – Tests: Link-Ziel mit und ohne gewählten Tag
- [ ] 2.2 Nicht angemeldet: „Anmelden, um eine Session zu planen“ mit Link zu `/login` – Test: Gast sieht den Hinweis, nicht den Knopf

## 3. Abschluss

- [ ] 3.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC + Handy): Tag wählen → „+ Session planen“ → Gebiet suchen → speichern → neue Session; Weg über die Gebietsseite unverändert

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #504 schließt über den PR
