# admin-kennzahlen Specification

## Purpose
Admins sehen auf einen Blick, wie ClimbConnect genutzt wird und wo Arbeit wartet – als zusammengefasste Zahlen ohne personenbezogene Daten, auch für Präsentationen.

## Requirements

### Requirement: Kennzahlen nur für Admins
Das System SHALL zusammengefasste Kennzahlen über einen eigenen Admin-Endpoint bereitstellen, der nur mit Admin-Rolle erreichbar ist.

#### Scenario: Admin ruft die Kennzahlen ab
- **WHEN** ein angemeldeter Admin die Kennzahlen abruft
- **THEN** antwortet das System mit 200 und allen Kennzahlen

#### Scenario: Normaler User oder Gast
- **WHEN** ein User ohne Admin-Rolle oder ein nicht angemeldeter Besucher die Kennzahlen abruft
- **THEN** antwortet das System mit 403 bzw. 401 und liefert keine Zahlen

### Requirement: Nur Summen, keine personenbezogenen Daten
Die Kennzahlen MUST ausschließlich aus Zählungen und Summen bestehen. Sie MUST keine Namen, E-Mail-Adressen, Benutzer-IDs oder einzelnen Begehungen von Personen enthalten.

#### Scenario: Antwort enthält keine Personendaten
- **WHEN** Benutzer mit Namen und Begehungen existieren und ein Admin die Kennzahlen abruft
- **THEN** enthält die Antwort keinen Benutzernamen und keine E-Mail-Adresse, nur Zahlen sowie Namen von Routen und Gebieten

### Requirement: Entwicklung über die letzten 12 Monate
Das System SHALL für die letzten 12 Kalendermonate (einschließlich des laufenden, Wiener Zeit) je Monat angeben: neue Benutzer, Begehungen, Sessions und Teilnahmen. Monate ohne Daten MUST mit 0 enthalten sein, damit Diagramme lückenlos sind.

#### Scenario: Monat ohne Aktivität
- **WHEN** in einem der letzten 12 Monate niemand registriert und nichts geloggt wurde
- **THEN** enthält die Antwort diesen Monat mit dem Wert 0

#### Scenario: Neue Begehung zählt im laufenden Monat
- **WHEN** ein User heute eine Begehung einträgt
- **THEN** steigt die Zahl der Begehungen im laufenden Monat und die Gesamtzahl um 1

#### Scenario: Vergangene Sessions zählen weiter
- **WHEN** eine Session vorbei ist und vom System aufgeräumt wurde
- **THEN** zählt sie weiterhin in ihrem Monat, einmal pro Session, mit ihrer Teilnehmerzahl

### Requirement: Gesamtzahlen
Das System SHALL Gesamtzahlen liefern für: Benutzer, Gebiete, Sektoren, Routen und Begehungen.

#### Scenario: Gesamtzahlen stimmen mit dem Bestand überein
- **WHEN** 3 Gebiete mit zusammen 20 Routen existieren
- **THEN** meldet das System 3 Gebiete und 20 Routen

### Requirement: Beliebteste Routen und Gebiete
Das System SHALL die bis zu 5 Routen und die bis zu 5 Gebiete mit den meisten Begehungen liefern, jeweils mit Name und Anzahl, absteigend sortiert. Routen und Gebiete ohne Begehung MUST NOT erscheinen.

#### Scenario: Reihenfolge nach Begehungen
- **WHEN** Route A 4 Begehungen und Route B 7 Begehungen hat
- **THEN** steht Route B vor Route A

#### Scenario: Noch keine Begehungen
- **WHEN** es keine Begehungen gibt
- **THEN** sind beide Listen leer

### Requirement: Offene Arbeit für Admins
Das System SHALL zählen: wartende Safety-Reports, offene Moderationsfälle und ungelesenes Feedback. In der Übersicht MUST jede dieser Zahlen zum zuständigen Admin-Reiter führen.

#### Scenario: Wartender Report
- **WHEN** ein Safety-Report auf Prüfung wartet
- **THEN** zählt er bei den wartenden Reports, und ein Klick auf die Kachel öffnet den Reiter „Reports“

#### Scenario: Gelesenes Feedback zählt nicht
- **WHEN** ein Admin ein Feedback als gelesen markiert
- **THEN** sinkt die Zahl des ungelesenen Feedbacks um 1

### Requirement: Topo-Fortschritt
Das System SHALL angeben, wie viele Routen eine eingezeichnete Topo-Linie haben, wie viele Routen es insgesamt gibt und wie viele Wandfotos existieren.

#### Scenario: Linie eingezeichnet
- **WHEN** für eine Route eine Linie auf einem Wandfoto gespeichert wird
- **THEN** steigt die Zahl der Routen mit Linie um 1

### Requirement: Reiter „Übersicht“ im Admin-Bereich
Der Admin-Bereich SHALL als ersten Reiter „Übersicht“ anzeigen, mit Kacheln für Gesamtzahlen und offene Arbeit, Balkendiagrammen für die Entwicklung pro Monat und den Top-Listen. Beim Öffnen des Admin-Bereichs ohne gewählten Reiter MUST die Übersicht erscheinen. Die Ansicht MUST am Handy (390 px) ohne seitliches Scrollen bedienbar sein.

#### Scenario: Admin öffnet den Admin-Bereich
- **WHEN** ein Admin `/admin` ohne Reiter-Angabe öffnet
- **THEN** sieht er die Übersicht mit Kacheln, Diagrammen und Top-Listen

#### Scenario: Kennzahlen können nicht geladen werden
- **WHEN** das Laden der Kennzahlen fehlschlägt
- **THEN** zeigt die Übersicht eine verständliche Fehlermeldung mit „Erneut versuchen“, und die anderen Reiter bleiben benutzbar
