## ADDED Requirements

### Requirement: Dunkler Modus
Die App SHALL eine helle und eine dunkle Darstellung anbieten. Ohne eigene Wahl SHALL sie der Systemeinstellung des Geräts folgen. Benutzer:innen SHALL zwischen „Hell“, „Dunkel“ und „System“ wählen können; die Wahl SHALL im Browser gespeichert bleiben. Auch im dunklen Modus SHALL normaler Text mindestens 4,5 : 1 Kontrast haben.

#### Scenario: Systemeinstellung dunkel
- **WHEN** ein Gerät auf dunkle Darstellung eingestellt ist und die Benutzer:in nichts gewählt hat
- **THEN** zeigt die App dunkle Hintergründe und helle Schrift

#### Scenario: Wahl wird gespeichert
- **WHEN** eine Benutzer:in „Dunkel“ wählt und die Seite später neu öffnet
- **THEN** ist weiterhin die dunkle Darstellung aktiv, auch wenn das System hell eingestellt ist

#### Scenario: Zurück zu System
- **WHEN** eine Benutzer:in „System“ wählt
- **THEN** folgt die Darstellung wieder der Systemeinstellung

#### Scenario: Lesbarkeit dunkel
- **WHEN** die Gebietsseite im dunklen Modus angezeigt wird
- **THEN** hat jeder normale Text mindestens 4,5 : 1 Kontrast zu seinem Hintergrund

#### Scenario: Kein Aufblitzen
- **WHEN** eine Benutzer:in mit gewählter dunkler Darstellung die App öffnet
- **THEN** erscheint die Seite von Anfang an dunkel, ohne kurz hell aufzublitzen

### Requirement: Farben nur über Tokens in Komponenten
Komponenten SHALL Farben für Hintergründe, Schrift und Rahmen ausschließlich über zentrale Design-Tokens setzen. Ausgenommen sind halbtransparente Abdunklungen über Fotos, die in beiden Darstellungen gleich bleiben sollen.

#### Scenario: Token ändert alle Stellen
- **WHEN** im dunklen Modus das Token für den Kartenhintergrund einen dunklen Wert hat
- **THEN** sind alle Karten der App dunkel, ohne dass eine Komponente eine eigene Farbe dafür setzt
