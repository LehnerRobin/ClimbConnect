# Tasks

## 1. Backend (#412)

- [ ] 1.1 Hilfsfunktion für Begehungen pro Route (nur Rotpunkt/Flash/Onsight) und reine Funktion für „beliebt“ (max. 3, mind. 3, Gleichstand → jüngere Begehung) – Unit-Tests grün
- [ ] 1.2 `GET /api/routes/{id}` und `GET /api/sectors/{id}/routes` liefern `ascentCount` und `lastAscentDate`, die Sektorliste zusätzlich `popular` – Integrationstests: Zählung, Projekt zählt nicht, Löschen senkt die Zahl, keine Personendaten
- [ ] 1.3 `GET /api/areas/{id}/classics?scale=` (Top 3, mind. 3 Begehungen, 404 bei unbekanntem Gebiet) – Integrationstests grün

## 2. Frontend (#413)

- [ ] 2.1 Typen in `areas.service.ts` und Methode für die Klassiker – Service-Test
- [ ] 2.2 Routenseite: „N× geklettert · zuletzt am …“ bzw. „Noch keine Begehung eingetragen“ – Komponententest
- [ ] 2.3 „beliebt“-Abzeichen in `route-badges` und in der Routenliste der Gebietsseite – Komponententest
- [ ] 2.4 Abschnitt „Klassiker“ auf der Gebietsseite mit Link zur Route, ausgeblendet ohne Klassiker – Komponententest

## 3. Abschluss

- [ ] 3.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC und Handybreite)

## Workflow follow-up

- Nach dem Merge: deployen, Change archivieren (schließt #411/#325)
