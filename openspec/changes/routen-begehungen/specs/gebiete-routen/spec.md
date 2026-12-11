## ADDED Requirements

### Requirement: Begehungen pro Route
Das System SHALL zu jeder Route die Anzahl der geschafften Begehungen (Status Rotpunkt, Flash oder Onsight) und das Datum der letzten solchen Begehung liefern – in der Routen-Detailansicht und in der Routenliste eines Sektors. Einträge mit Status Projekt MUST NOT mitgezählt werden. Die Angaben MUST ohne Anmeldung abrufbar sein und MUST NOT Namen oder Benutzer-IDs enthalten.

#### Scenario: Route mit Begehungen
- **WHEN** drei User eine Route als Rotpunkt eingetragen haben, die letzte am 03.11.2026
- **THEN** zeigt die Route „3× geklettert“ und „zuletzt am 03.11.2026“

#### Scenario: Projekt zählt nicht
- **WHEN** ein User eine Route nur als Projekt eingetragen hat
- **THEN** bleibt die Anzahl der Begehungen unverändert und das Datum der letzten Begehung ändert sich nicht

#### Scenario: Noch keine Begehung
- **WHEN** für eine Route keine geschaffte Begehung eingetragen ist
- **THEN** liefert das System die Anzahl 0 ohne Datum, und die Routenseite zeigt „Noch keine Begehung eingetragen“

#### Scenario: Gelöschter Logbuch-Eintrag
- **WHEN** ein User seinen Logbuch-Eintrag zu einer Route löscht
- **THEN** sinkt die Anzahl um 1 und das Datum der letzten Begehung ergibt sich aus den verbleibenden Einträgen

#### Scenario: Keine Personendaten
- **WHEN** jemand die Route ohne Anmeldung abruft
- **THEN** enthält die Antwort Anzahl und Datum, aber keinen Namen und keine Benutzer-ID

### Requirement: „Beliebt“-Markierung im Sektor
In der Routenliste eines Sektors SHALL das System die bis zu 3 Routen mit den meisten Begehungen als „beliebt“ kennzeichnen. Eine Route MUST mindestens 3 Begehungen haben, um als „beliebt“ zu gelten. Bei gleicher Anzahl MUST die Route mit der jüngeren letzten Begehung bevorzugt werden.

#### Scenario: Meistbegangene Routen werden markiert
- **WHEN** ein Sektor fünf Routen mit 9, 7, 5, 4 und 1 Begehungen hat
- **THEN** sind genau die Routen mit 9, 7 und 5 Begehungen als „beliebt“ markiert

#### Scenario: Zu wenige Begehungen
- **WHEN** keine Route eines Sektors mindestens 3 Begehungen hat
- **THEN** ist keine Route als „beliebt“ markiert

### Requirement: Klassiker eines Gebiets
Das System SHALL für jedes Gebiet die bis zu 3 Routen mit den meisten Begehungen (mindestens 3) als „Klassiker“ liefern, jeweils mit Name, Sektor, Grad in der gewünschten Skala und Anzahl Begehungen. Die Gebietsseite SHALL diese Klassiker mit Link zur Route anzeigen und den Abschnitt ausblenden, wenn es keine gibt.

#### Scenario: Gebiet mit Klassikern
- **WHEN** ein Gebiet Routen mit 12, 8, 6 und 3 Begehungen hat
- **THEN** zeigt die Gebietsseite die drei Routen mit 12, 8 und 6 Begehungen als Klassiker in dieser Reihenfolge

#### Scenario: Gebiet ohne Klassiker
- **WHEN** keine Route des Gebiets mindestens 3 Begehungen hat
- **THEN** erscheint auf der Gebietsseite kein Abschnitt „Klassiker“

#### Scenario: Unbekanntes Gebiet
- **WHEN** die Klassiker eines nicht existierenden Gebiets abgefragt werden
- **THEN** antwortet das System mit 404
