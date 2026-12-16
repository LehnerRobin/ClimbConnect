## Purpose

Jede Seite der App hat einen eigenen, gut erkennbaren Browser-Tab-Titel, damit Benutzer:innen Tabs, Lesezeichen und Einträge im Browser-Verlauf unterscheiden können.

## ADDED Requirements

### Requirement: Eigener Titel für jede Seite
Jede Seite SHALL einen eigenen Browser-Tab-Titel im Format „Seitenname · ClimbConnect“ haben. Die Startseite SHALL den Titel „ClimbConnect — Klettergebiete, Routen & Sessions in OÖ“ behalten.

#### Scenario: Feste Seite
- **WHEN** ein Besucher die Seite „Sessions“ öffnet
- **THEN** lautet der Tab-Titel „Sessions · ClimbConnect“

#### Scenario: Seitenwechsel
- **WHEN** ein Besucher von „Sessions“ zu „Klettergebiete“ wechselt
- **THEN** ändert sich der Tab-Titel zu „Klettergebiete · ClimbConnect“

#### Scenario: Startseite
- **WHEN** ein Besucher die Startseite öffnet
- **THEN** lautet der Tab-Titel „ClimbConnect — Klettergebiete, Routen & Sessions in OÖ“

### Requirement: Detailseiten zeigen den Namen im Titel
Gebiets-, Routen-, Session- und öffentliche Profilseiten SHALL nach dem Laden den Namen des angezeigten Eintrags im Tab-Titel zeigen; die Routenseite zusätzlich den Grad in der Skala der Benutzer:in. Solange die Daten laden oder nicht geladen werden konnten, SHALL ein allgemeiner Titel der Seitenart stehen.

#### Scenario: Gebietsseite
- **WHEN** die Gebietsseite von „Steinbruch Dörnbach“ fertig geladen ist
- **THEN** lautet der Tab-Titel „Steinbruch Dörnbach · ClimbConnect“

#### Scenario: Routenseite mit Grad
- **WHEN** die Routenseite einer Route „Kante“ mit Grad 6a geladen ist und die Benutzer:in die französische Skala eingestellt hat
- **THEN** lautet der Tab-Titel „Kante (6a) · ClimbConnect“

#### Scenario: Daten laden noch
- **WHEN** eine Gebietsseite geöffnet wird und die Daten noch nicht da sind
- **THEN** lautet der Tab-Titel „Gebiet · ClimbConnect“

#### Scenario: Weiter zur nächsten Detailseite
- **WHEN** ein Besucher von der Gebietsseite „Steinbruch Dörnbach“ zur Gebietsseite eines anderen Gebiets wechselt
- **THEN** zeigt der Tab-Titel nach dem Laden den Namen des neuen Gebiets
