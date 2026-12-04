# fortschritt Specification

## Purpose
Eigene Begehungen und Projekte im Logbuch festhalten und auswerten.

## Requirements

### Requirement: Begehung eintragen
Ein angemeldeter Benutzer SHALL zu einer Route Status (Projekt, Rotpunkt, Flash, Onsight), Begehungsart (Toprope, Vorstieg), Anzahl Versuche, Notiz und eine subjektive Gradbewertung eintragen können.

#### Scenario: Projekt eintragen
- **WHEN** ein Benutzer eine Route als Projekt speichert
- **THEN** erscheint sie unter „Deine Projekte“ auf Startseite und im Logbuch

### Requirement: Statistiken
Das Logbuch SHALL Grad-Entwicklung (Rotpunkt-Grad pro Monat), Anzahl Routen, offene Projekte und Lieblingsgebiet zeigen.

#### Scenario: Noch keine Begehungen
- **WHEN** ein Benutzer noch nichts eingetragen hat
- **THEN** zeigt das Logbuch einen Hinweis statt eines leeren Diagramms

### Requirement: Community-Grad
Aus den subjektiven Gradbewertungen SHALL ein Community-Grad pro Route berechnet werden.

#### Scenario: Mehrere Bewertungen
- **WHEN** mehrere Benutzer eine Route bewertet haben
- **THEN** wird der Community-Grad neben dem offiziellen Grad angezeigt
