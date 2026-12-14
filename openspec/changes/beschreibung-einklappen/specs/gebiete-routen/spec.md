## ADDED Requirements

### Requirement: Gebietsbeschreibung am Handy einklappbar
Auf schmalen Bildschirmen (bis 600 px Breite) SHALL die Gebietsbeschreibung im Kopfbereich der Gebietsseite zunächst auf 3 Zeilen gekürzt sein. Ist sie dadurch abgeschnitten, SHALL darunter ein Knopf „mehr lesen“ erscheinen, der den ganzen Text zeigt und danach „weniger“ heißt. Der Knopf SHALL Screenreadern melden, ob der Text auf- oder zugeklappt ist. Auf breiteren Bildschirmen SHALL die Beschreibung vollständig angezeigt werden, ohne Knopf.

#### Scenario: Lange Beschreibung am Handy
- **WHEN** die Gebietsseite eines Gebiets mit einer Beschreibung über mehr als 3 Zeilen auf einem 375 px breiten Bildschirm geöffnet wird
- **THEN** sind nur 3 Zeilen der Beschreibung sichtbar und darunter steht „mehr lesen“

#### Scenario: Aufklappen und wieder zuklappen
- **WHEN** die Benutzer:in auf „mehr lesen“ tippt
- **THEN** ist die ganze Beschreibung sichtbar und der Knopf heißt „weniger“
- **AND** ein Tipp auf „weniger“ kürzt die Beschreibung wieder auf 3 Zeilen

#### Scenario: Kurze Beschreibung
- **WHEN** die Beschreibung eines Gebiets in 3 Zeilen passt
- **THEN** wird kein Knopf angezeigt

#### Scenario: Großer Bildschirm
- **WHEN** die Gebietsseite auf einem 1366 px breiten Bildschirm geöffnet wird
- **THEN** ist die ganze Beschreibung sichtbar und es gibt keinen Knopf

#### Scenario: Inhalt im ersten Bildschirm
- **WHEN** die Gebietsseite „Steinbruch Dörnbach“ auf einem 375 × 812 px großen Bildschirm geöffnet wird
- **THEN** endet der Kopfbereich innerhalb des ersten Bildschirms
