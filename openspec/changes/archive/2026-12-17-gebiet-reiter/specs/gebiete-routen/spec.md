## ADDED Requirements

### Requirement: Gebietsseite in Reitern
Die Gebietsseite SHALL ihre Inhalte unter dem Kopfbereich in vier Reiter gliedern: „Übersicht“, „Routen“, „Sessions“ und „Anreise“. Es SHALL immer genau ein Reiter sichtbar sein. Der gewählte Reiter SHALL in der Adresse stehen (`?tab=uebersicht|routen|sessions|anreise`); ohne oder mit unbekannter Angabe SHALL „Übersicht“ gezeigt werden. Die Reiter SHALL per Tastatur (Pfeiltasten) bedienbar und für Screenreader als Reiter erkennbar sein.

#### Scenario: Reiter wechseln
- **WHEN** eine Benutzer:in auf der Gebietsseite „Anreise“ wählt
- **THEN** sind Zustieg, Parken und „Navigation starten“ sichtbar und die Routenlisten nicht
- **AND** die Adresse endet auf `?tab=anreise`

#### Scenario: Link teilen oder neu laden
- **WHEN** jemand `/areas/41?tab=sessions` öffnet
- **THEN** ist der Reiter „Sessions“ mit Kalender und kommenden Sessions gewählt

#### Scenario: Zurück-Taste
- **WHEN** eine Benutzer:in von „Übersicht“ zu „Routen“ wechselt und dann die Zurück-Taste des Browsers drückt
- **THEN** ist wieder „Übersicht“ gewählt

#### Scenario: Bestehender Sektoren-Link
- **WHEN** jemand von einer Session-Seite den Link zu den Sektoren des Gebiets (`/areas/41#sektoren`) öffnet
- **THEN** ist der Reiter „Routen“ gewählt und die Seite springt zu den Sektoren

#### Scenario: Handy
- **WHEN** die Gebietsseite auf einem 375 px breiten Bildschirm nach unten gescrollt wird
- **THEN** bleibt die Reiter-Leiste oben sichtbar und alle vier Reiter sind per Wischen erreichbar

#### Scenario: Unbekannter Reiter
- **WHEN** jemand `/areas/41?tab=xyz` öffnet
- **THEN** ist „Übersicht“ gewählt
