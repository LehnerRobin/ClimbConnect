## ADDED Requirements

### Requirement: Lade-Platzhalter auf den Hauptseiten
Gebietsliste, Gebietsseite, Sessions-Seite und Logbuch SHALL während des Ladens graue Platzhalter in der ungefähren Form des späteren Inhalts zeigen statt eines reinen „wird geladen“-Texts. Die Platzhalter SHALL für Screenreader als „wird geladen“ angesagt werden. Bei der Systemeinstellung „weniger Bewegung“ SHALL kein Schimmer-Effekt laufen.

#### Scenario: Gebietsliste lädt
- **WHEN** die Gebietsliste geöffnet wird und die Gebiete noch nicht geladen sind
- **THEN** erscheint ein Raster aus Karten-Platzhaltern und kein Text „Gebiete werden geladen...“

#### Scenario: Inhalt erscheint ohne großen Sprung
- **WHEN** die Daten der Sessions-Seite fertig geladen sind
- **THEN** ersetzen die Listenzeilen die Platzhalter an derselben Stelle, ohne dass die Überschriften und Filter darüber verrutschen

#### Scenario: Screenreader
- **WHEN** ein Screenreader den Ladebereich erreicht
- **THEN** sagt er „wird geladen“ an

#### Scenario: Weniger Bewegung
- **WHEN** im System „weniger Bewegung“ eingestellt ist
- **THEN** sind die Platzhalter ruhig grau ohne Schimmer
