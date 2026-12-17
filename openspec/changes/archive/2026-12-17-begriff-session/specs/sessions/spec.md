## ADDED Requirements

### Requirement: Einheitlicher Begriff „Session“
Die Benutzeroberfläche SHALL für Kletterverabredungen ausschließlich den Begriff „Session“ (Mehrzahl „Sessions“) verwenden – in Überschriften, Knöpfen, Meldungen, leeren Zuständen, Vorlesetexten, im Kalender-Export und in den rechtlichen Seiten. Das Wort „Termin“ SHALL in vom Frontend erzeugten Texten nicht mehr vorkommen.

#### Scenario: Sessions-Seite
- **WHEN** ein Besucher die Sessions-Seite öffnet
- **THEN** heißen Überschrift, Filter und leere Zustände „Sessions“ und nirgends „Termine“

#### Scenario: Gebietsseite
- **WHEN** ein Besucher die Gebietsseite öffnet
- **THEN** heißt der Bereich mit den geplanten Verabredungen „Kommende Sessions“ und die Kopfzeile zeigt „N Sessions“

#### Scenario: Screenreader
- **WHEN** ein Screenreader einen Knopf oder Link zu einer Verabredung vorliest
- **THEN** enthält der Vorlesetext „Session“ und nicht „Termin“

#### Scenario: Kalender-Export
- **WHEN** eine Benutzer:in eine Session in ihren Kalender exportiert
- **THEN** verwendet der Kalendereintrag den Begriff „Session“
