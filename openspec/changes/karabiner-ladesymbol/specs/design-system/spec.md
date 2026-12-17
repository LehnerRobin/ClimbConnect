## ADDED Requirements

### Requirement: Lade-Symbol bei Aktionen
Während eine vom User ausgelöste Aktion läuft (Speichern, Hochladen, Anmelden, Beitreten/Austreten), SHALL der auslösende Knopf einen drehenden Karabiner mit einem kurzen Text zeigen und gesperrt sein, bis die Anfrage fertig ist. Danach SHALL der Knopf wieder seinen normalen Text zeigen. Seiten- und Listen-Ladezustände SHALL weiterhin Lade-Platzhalter verwenden.

#### Scenario: Begehung speichern
- **WHEN** der User im Formular „Begehung eintragen“ auf Speichern klickt und die Antwort noch aussteht
- **THEN** zeigt der Knopf den Karabiner und „Speichert …“ und ist gesperrt

#### Scenario: Kein Doppelklick
- **WHEN** der User auf „Anmelden“ klickt und während der laufenden Anfrage noch einmal klickt
- **THEN** wird nur eine Anmelde-Anfrage geschickt

#### Scenario: Fehler
- **WHEN** die Anfrage fehlschlägt
- **THEN** verschwindet der Karabiner, der Knopf ist wieder klickbar und die bisherige Fehlermeldung erscheint

#### Scenario: Seite lädt
- **WHEN** eine Seite wie die Gebietsliste ihre Daten lädt
- **THEN** erscheinen weiterhin die grauen Lade-Platzhalter und kein Karabiner

### Requirement: Lade-Symbol barrierefrei
Der Karabiner SHALL rein dekorativ sein; was gerade passiert, SHALL Screenreadern als Statusmeldung angesagt werden. Bei der Systemeinstellung „weniger Bewegung“ SHALL sich der Karabiner nicht drehen. Seine Farbe SHALL der Textfarbe des Knopfs folgen.

#### Scenario: Screenreader
- **WHEN** ein Screenreader-User „Session beitreten“ auslöst
- **THEN** hört er eine Statusmeldung wie „wird gespeichert“, und das Symbol selbst wird nicht vorgelesen

#### Scenario: Weniger Bewegung
- **WHEN** im System „weniger Bewegung“ eingestellt ist und eine Aktion läuft
- **THEN** steht der Karabiner still, der Text „Speichert …“ ist trotzdem sichtbar

#### Scenario: Dunkler Knopf
- **WHEN** die Aktion in einem dunklen Knopf mit heller Schrift läuft
- **THEN** ist der Karabiner ebenfalls hell und gut sichtbar
