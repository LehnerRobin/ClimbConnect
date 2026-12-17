## ADDED Requirements

### Requirement: Mindestkontrast für Text
Normaler Text SHALL zu seinem Hintergrund einen Kontrast von mindestens 4,5 : 1 haben, großer Text (ab 24 px oder ab 18,66 px fett) mindestens 3 : 1. Für orangen Text auf hellem Grund SHALL eine eigene, dunklere Text-Farbe aus den zentralen Design-Tokens verwendet werden; das helle Orange SHALL nur für Flächen, Knöpfe, Rahmen und Symbole dienen.

#### Scenario: Link auf hellem Grund
- **WHEN** ein Link wie „Melde dich an“ auf hellem Seitenhintergrund angezeigt wird
- **THEN** hat seine Schrift mindestens 4,5 : 1 Kontrast zum Hintergrund

#### Scenario: Knopf bleibt hell
- **WHEN** ein Haupt-Knopf (z. B. „Suchen“) angezeigt wird
- **THEN** hat er weiterhin die helle orange Fläche

### Requirement: Mindestschriftgröße
Kein Text der App SHALL kleiner als 12 px dargestellt werden, auch nicht in Elementen, die sich der verfügbaren Breite anpassen.

#### Scenario: Wetter-Kasten am Handy
- **WHEN** die Gebietsseite auf einem 375 px breiten Bildschirm angezeigt wird
- **THEN** sind Tag, Temperatur und Regenmenge im Wetter-Kasten mindestens 12 px groß

#### Scenario: Gebietsseite insgesamt
- **WHEN** die Gebietsseite „Steinbruch Dörnbach“ vollständig geladen ist
- **THEN** ist kein sichtbarer Text kleiner als 12 px
