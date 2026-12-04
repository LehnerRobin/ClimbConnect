# offline Specification

## Purpose
App und angesehene Gebietsdaten am Fels ohne Empfang nutzbar machen.

## Requirements

### Requirement: Offline-Speicher
Die App SHALL angesehene öffentliche Gebietsdaten, Topos und Bilder im Browser speichern und ohne Netz anzeigen; persönliche Daten werden nie gespeichert.

#### Scenario: Ohne Empfang
- **WHEN** der Benutzer ohne Netz ein zuvor angesehenes Gebiet öffnet
- **THEN** wird der gespeicherte Stand mit dem Hinweis „Offline“ angezeigt

### Requirement: Löschen beim Abmelden
Beim Abmelden SHALL der Offline-Speicher gelöscht werden.

#### Scenario: Abmelden
- **WHEN** ein Benutzer sich abmeldet
- **THEN** sind alle gespeicherten Daten entfernt
