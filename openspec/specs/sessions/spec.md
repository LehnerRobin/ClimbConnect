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

### Requirement: Session direkt von der Sessions-Seite planen
Die Sessions-Seite SHALL angemeldeten Benutzer:innen jederzeit einen Knopf „+ Session planen“ anbieten. Er SHALL zum Session-Formular führen, in dem das Gebiet per Suche ausgewählt wird; ohne gewähltes Gebiet SHALL das Speichern abgelehnt werden. Ist im Kalender ein heutiger oder zukünftiger Tag gewählt, SHALL dieser als Datum vorausgefüllt sein. Nicht angemeldete Besucher SHALL stattdessen einen Hinweis mit Link zur Anmeldung sehen.

#### Scenario: Session ohne Umweg planen
- **WHEN** eine angemeldete Benutzer:in auf der Sessions-Seite „+ Session planen“ wählt, ein Gebiet sucht und auswählt und das Formular speichert
- **THEN** wird die Session für dieses Gebiet angelegt und die Benutzer:in sieht die neue Session

#### Scenario: Gewählter Kalendertag wird übernommen
- **WHEN** im Kalender der 20.12. gewählt ist und die Benutzer:in „+ Session planen“ wählt
- **THEN** ist im Formular der 20.12. als Datum eingetragen

#### Scenario: Vergangener Tag gewählt
- **WHEN** im Kalender ein Tag in der Vergangenheit gewählt ist und die Benutzer:in „+ Session planen“ wählt
- **THEN** ist im Formular das heutige Datum eingetragen

#### Scenario: Kein Gebiet gewählt
- **WHEN** die Benutzer:in das Formular ohne gewähltes Gebiet speichert
- **THEN** wird nichts angelegt und das Formular meldet „Bitte wähle ein Gebiet.“

#### Scenario: Nicht angemeldet
- **WHEN** ein nicht angemeldeter Besucher die Sessions-Seite öffnet
- **THEN** sieht er statt des Knopfs den Hinweis „Anmelden, um eine Session zu planen“ mit Link zur Anmeldung

#### Scenario: Weg über die Gebietsseite
- **WHEN** eine Benutzer:in auf der Gebietsseite eine Session planen will
- **THEN** zeigt das Formular kein Gebietsfeld, weil das Gebiet bereits feststeht
