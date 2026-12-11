## ADDED Requirements

### Requirement: Quelle und Erschließer pro Gebiet
Das System SHALL pro Gebiet eine optionale Quellenangabe (freier Text, höchstens 500 Zeichen) speichern, die nur Admins bearbeiten dürfen und die auf der Gebietsseite für alle sichtbar ist.

#### Scenario: Gebiet mit Quelle ansehen
- **WHEN** jemand ein Gebiet mit Quellenangabe öffnet
- **THEN** steht die Quelle klein unten auf der Gebietsseite, beschriftet mit „Quelle:“

#### Scenario: Gebiet ohne Quelle
- **WHEN** ein Gebiet keine Quellenangabe hat
- **THEN** wird auf der Gebietsseite keine Quellenzeile angezeigt

#### Scenario: Admin trägt Quelle ein
- **WHEN** ein Admin im Gebietsformular eine Quelle einträgt und speichert
- **THEN** ist sie sofort auf der Gebietsseite sichtbar
- **AND** eine leere Eingabe entfernt die Quelle

#### Scenario: Zu lange Quelle
- **WHEN** eine Quelle mit mehr als 500 Zeichen gespeichert werden soll
- **THEN** antwortet die API mit 400 und speichert nichts

#### Scenario: Import übernimmt die Quelle
- **WHEN** das Import-Skript ein `topo.json` mit `area.source` importiert und das Gebiet noch keine Quelle hat
- **THEN** wird die Quelle am Gebiet gesetzt
- **AND** eine bereits vorhandene Quelle wird nicht überschrieben
