## MODIFIED Requirements

### Requirement: Kompakte Gebietsliste
Die Gebietsliste SHALL die Gebiete als kompaktes Raster gleich hoher Karten zeigen: mindestens 3 Karten pro Reihe ab 1100 px Breite, 2 auf Tablets und 1 am Handy. Jede Karte SHALL Name, Ort, Ø-Grad, Anzahl Routen, Routen je Gradbereich, Leute heute (bzw. jetzt dort), eine eventuelle Sperre und das Favoriten-Herz zeigen; die Beschreibung SHALL auf höchstens 2 Zeilen gekürzt sein.

#### Scenario: Viele Gebiete auf einen Blick am PC
- **WHEN** ein Besucher die Gebietsliste auf einem 1366 px breiten Bildschirm öffnet
- **THEN** stehen mindestens 3 Gebiete nebeneinander in einer Reihe
- **AND** ist die Seite mindestens 70 % kürzer als die bisherige Liste mit denselben Gebieten

#### Scenario: Handy
- **WHEN** die Gebietsliste auf einem 375 px breiten Bildschirm angezeigt wird
- **THEN** steht pro Reihe eine Karte, ohne waagrechtes Scrollen

#### Scenario: Routenzahl und Grad sichtbar
- **WHEN** ein Gebiet Routen in den Gradbereichen 5 (3 Routen) und 6 (4 Routen) hat
- **THEN** zeigt seine Karte „7 Routen“, den Ø-Grad und die Routen je Gradbereich

#### Scenario: Gebiet ohne Routen
- **WHEN** ein Gebiet noch keine Routen hat
- **THEN** zeigt seine Karte „Routen folgen“ statt eines Ø-Grads
