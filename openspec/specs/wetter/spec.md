# wetter Specification

## Purpose
Wettervorhersage pro Gebiet als Entscheidungshilfe für Klettertage.

## Requirements

### Requirement: Vorhersage pro Gebiet
Das System SHALL für Gebiete mit Koordinaten eine 7-Tage-Vorhersage (Open-Meteo) liefern und jeden Tag als trocken, Regen/Frost möglich oder Regentag/Eis einstufen.

#### Scenario: Frost
- **WHEN** die Höchsttemperatur 2 °C oder weniger beträgt
- **THEN** wird der Tag nicht als trocken eingestuft

### Requirement: Wetter auf der Karte
Die Karte SHALL die Ampel aller Gebiete für heute, morgen und übermorgen zeigen.

#### Scenario: Tag wechseln
- **WHEN** der Benutzer „Morgen“ wählt
- **THEN** zeigen alle Pins die Einstufung für morgen
