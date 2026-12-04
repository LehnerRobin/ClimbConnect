# sessions Specification

## Purpose
Gemeinsame Klettertage (Sessions) planen, beitreten und austreten.

## Requirements

### Requirement: Session erstellen
Ein angemeldeter Benutzer SHALL eine Session mit Gebiet, Datum, Uhrzeit, Beschreibung sowie Mindest- und Maximalanzahl Teilnehmer erstellen können.

#### Scenario: Session anlegen
- **WHEN** ein Benutzer eine Session für ein Gebiet speichert
- **THEN** erscheint sie im Kalender des Gebiets und unter Sessions

### Requirement: Beitreten und Austreten
Benutzer SHALL einer Session beitreten und wieder austreten können; eine volle Session nimmt niemanden mehr auf.

#### Scenario: Volle Session
- **WHEN** die Maximalanzahl erreicht ist
- **THEN** kann kein weiterer Benutzer beitreten

### Requirement: Durchschnittsgrad der Teilnehmer
Eine Session SHALL den Durchschnittsgrad der Teilnehmer in der Skala des Benutzers zeigen.

#### Scenario: Teilnehmer mit Begehungen
- **WHEN** Teilnehmer Rotpunkt-Begehungen haben
- **THEN** wird ihr Durchschnittsgrad angezeigt
