## ADDED Requirements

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
- **THEN** zeigt seine Karte „noch keine Routen“ statt eines Ø-Grads

### Requirement: Keine wiederholten Platzhalter-Fotos in der Gebietsliste
Gebiete ohne eigenes Foto SHALL in der Gebietsliste eine ruhige Farbfläche mit Berg-Symbol statt eines Ersatzfotos zeigen. Dasselbe SHALL gelten, wenn das eigene Foto nicht geladen werden kann.

#### Scenario: Gebiet ohne Foto
- **WHEN** ein Gebiet kein eigenes Foto hat
- **THEN** zeigt seine Karte die Farbfläche mit Berg-Symbol und kein Foto

#### Scenario: Foto lädt nicht
- **WHEN** das eigene Foto eines Gebiets nicht geladen werden kann
- **THEN** zeigt seine Karte stattdessen die Farbfläche mit Berg-Symbol

#### Scenario: Gebiet mit eigenem Foto
- **WHEN** ein Gebiet ein eigenes Foto hat
- **THEN** zeigt seine Karte dieses Foto

#### Scenario: Startseite unverändert
- **WHEN** die Startseite „Beliebte Klettergebiete“ zeigt
- **THEN** werden dort für Gebiete ohne Foto weiterhin Ersatzfotos verwendet
