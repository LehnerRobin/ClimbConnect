# design-system Specification

## Purpose
Einheitliches Erscheinungsbild der ganzen App: eine Schriftfamilie, eine Typografie-Skala und zentrale Design-Tokens, damit alle Seiten zusammenpassen und gut lesbar sind.

## Requirements

### Requirement: Eine Schriftfamilie
Die App SHALL für alle Texte und Überschriften genau eine Schriftfamilie (die vom Team gewählte Variante) verwenden. Zusätzlich ist nur eine Monospace-Schrift für Grade/Zahlen erlaubt; Zier- und Handschriften SHALL NOT verwendet werden.

#### Scenario: Startseite und Unterseite
- **WHEN** ein Besucher von der Startseite auf eine Gebietsseite wechselt
- **THEN** sind Überschriften und Texte auf beiden Seiten in derselben Schriftfamilie gesetzt

#### Scenario: Keine Handschrift
- **WHEN** eine beliebige Seite geladen wird
- **THEN** wird keine Handschrift- oder Zierschrift-Datei geladen

### Requirement: Typografie-Skala
Überschriften SHALL einer festen Skala folgen (h1 40 px, h2 30 px, h3 20 px, Fließtext 16 px, klein 14 px, auf schmalen Bildschirmen höchstens 20 % kleiner). Fließtext SHALL am Handy mindestens 14 px groß sein.

#### Scenario: Großer Bildschirm
- **WHEN** die Startseite auf einem 1920 px breiten Bildschirm angezeigt wird
- **THEN** ist keine Abschnittsüberschrift größer als 56 px

### Requirement: Zentrale Design-Tokens
Schrift, Farben, Abstände und Radien SHALL nur in den globalen Design-Tokens definiert sein; Komponenten SHALL diese Tokens verwenden statt eigener Werte (z. B. keine `--home-*`-Schriftvariablen).

#### Scenario: Schrift zentral ändern
- **WHEN** ein Entwickler die Schrift-Variable in den globalen Tokens ändert
- **THEN** ändert sich die Schrift auf allen Seiten, ohne dass Komponenten angepasst werden müssen
