## ADDED Requirements

### Requirement: Keine Null-Anzeigen
Zähler-Badges und Kennzahlen (Besucher heute, Sessions heute, Sessions und Sektoren eines Gebiets, Leute in den nächsten 7 Tagen) SHALL nur angezeigt werden, wenn ihr Wert größer als 0 ist. Ein Abschnitt, in dem dadurch keine Kennzahl übrig bleibt, SHALL ausgeblendet werden.

#### Scenario: Gebietskarte ohne Besucher
- **WHEN** ein Gebiet heute keine Besucher und keine Sessions hat
- **THEN** zeigt seine Karte in der Gebietsliste weder „0 heute“ noch „0 Sessions heute“

#### Scenario: Gebiet mit Besuchern
- **WHEN** heute 3 Leute in ein Gebiet kommen
- **THEN** zeigt seine Karte „3 heute“

#### Scenario: Kopfzeile der Gebietsliste
- **WHEN** heute niemand in ein Gebiet kommt und in den nächsten 7 Tagen niemand geplant hat
- **THEN** zeigt der Kopf der Gebietsliste nur die Anzahl der Gebiete, ohne „0 Besucher heute“ oder „0 Leute in den nächsten 7 Tagen“

### Requirement: Leere Zustände mit nächster Aktion
Bereiche ohne Inhalt auf Startseite, Gebietsliste, Gebietsseite und Sessions-Seite SHALL einen einheitlich gestalteten Hinweis (Symbol, ein Satz) zeigen und, wo es eine sinnvolle nächste Aktion gibt, einen Knopf dazu.

#### Scenario: Startbild ohne Sessions
- **WHEN** die Startseite geladen wird und keine Session geplant ist
- **THEN** zeigt das Startbild „Noch keine Session geplant“ und einen Knopf „Erste Session planen“

#### Scenario: Gebiet ohne Sessions
- **WHEN** die Gebietsseite eines Gebiets ohne geplante Sessions geöffnet wird
- **THEN** zeigt der Sessions-Bereich einen Hinweis mit Knopf, um hier eine Session zu planen

#### Scenario: Gebiet ohne Routen
- **WHEN** ein Gebiet noch keine Routen hat
- **THEN** steht dort „Routen folgen“ statt „noch keine Routen“
