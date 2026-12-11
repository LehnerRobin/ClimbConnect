## ADDED Requirements

### Requirement: Erschließer pro Gebiet
Das System SHALL pro Gebiet eine optionale Angabe der Erschließer (freier Text, höchstens 300 Zeichen) speichern, die nur Admins bearbeiten dürfen und die auf der Gebietsseite für alle sichtbar ist. Kletterführer werden nicht als Quelle angegeben.

#### Scenario: Gebiet mit Erschließern ansehen
- **WHEN** jemand ein Gebiet mit Erschließer-Angabe öffnet
- **THEN** steht klein unten auf der Gebietsseite „Erschlossen von: … – danke!“

#### Scenario: Gebiet ohne Erschließer
- **WHEN** ein Gebiet keine Erschließer-Angabe hat
- **THEN** wird keine solche Zeile angezeigt

#### Scenario: Admin trägt Erschließer ein
- **WHEN** ein Admin im Gebietsformular Erschließer einträgt und speichert
- **THEN** ist die Angabe sofort auf der Gebietsseite sichtbar
- **AND** eine leere Eingabe entfernt sie wieder

#### Scenario: Zu lange Angabe
- **WHEN** eine Angabe mit mehr als 300 Zeichen gespeichert werden soll
- **THEN** antwortet die API mit 400 und speichert nichts

#### Scenario: Import übernimmt die Erschließer
- **WHEN** das Import-Skript ein `topo.json` mit `area.developedBy` importiert und das Gebiet noch keine Angabe hat
- **THEN** wird sie am Gebiet gesetzt
- **AND** eine bereits vorhandene Angabe wird nicht überschrieben
