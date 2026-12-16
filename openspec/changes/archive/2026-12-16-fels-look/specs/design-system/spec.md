## ADDED Requirements

### Requirement: Gemeinsamer Fels-Look
Startseite und Unterseiten SHALL denselben Kalkfels-Hintergrund verwenden. Kopfbereiche und
abgesetzte Flächen SHALL mit einer Felskante statt eines Papierrisses enden. Hintergrund und Kanten
SHALL an einer zentralen Stelle definiert sein, damit sie auf allen Seiten gleich aussehen.

#### Scenario: Unterseite ohne eigene Gestaltung
- **WHEN** ein Besucher eine Unterseite öffnet, die keine eigenen Hintergrund-Regeln hat (z. B. Impressum)
- **THEN** zeigt sie denselben Kalkfels-Hintergrund und dieselbe Felskante unter dem Kopfbereich wie die Gebietsliste

#### Scenario: Kein seitliches Scrollen
- **WHEN** eine Seite bei 390 px, 1100 px oder 1440 px Breite angezeigt wird
- **THEN** lässt sie sich nicht waagrecht scrollen

### Requirement: Seil als reine Dekoration
Das Seil mit Umlenker und kletterndem Männchen SHALL reine Dekoration sein: nicht anklickbar,
für Screenreader unsichtbar und ohne Animation, wenn das Betriebssystem „Weniger Bewegung“ meldet.
Es SHALL auf Bildschirmen breiter als 900 px auf allen Seiten außer dem Admin-Bereich erscheinen,
auf schmaleren Bildschirmen nur auf der Startseite. Inhalte SHALL nie vom Seil verdeckt werden;
Menü, Dialoge, Lightbox und Meldungen SHALL über dem Seil liegen.

#### Scenario: Klettern beim Scrollen
- **WHEN** ein Besucher am PC eine Seite nach unten scrollt
- **THEN** klettert das Männchen am Seil mit, und am Seitenende steht es auf dem Footer

#### Scenario: Admin-Bereich
- **WHEN** ein Admin den Admin-Bereich öffnet
- **THEN** gibt es kein Seil und der Inhalt nutzt die volle Breite

#### Scenario: Handy
- **WHEN** eine Unterseite auf einem 390 px breiten Bildschirm geöffnet wird
- **THEN** gibt es kein Seil und der Inhalt nutzt die volle Breite

#### Scenario: Weniger Bewegung
- **WHEN** das Betriebssystem „Weniger Bewegung“ meldet
- **THEN** bewegt sich das Männchen nicht

#### Scenario: Screenreader
- **WHEN** ein Screenreader die Seite vorliest
- **THEN** wird das Seil nicht erwähnt und ist nicht fokussierbar

#### Scenario: Seitenwechsel
- **WHEN** ein Besucher zu einer anderen Seite wechselt
- **THEN** startet das Männchen wieder oben und das Seil endet genau am Footer, auch nachdem Inhalte nachgeladen wurden

### Requirement: Gebiete ohne Foto
Gebiete ohne eigenes Foto SHALL keine Fotos fremder Berge zeigen. Gibt es ein mitgeliefertes Foto
genau dieses Gebiets, SHALL dieses gezeigt werden; sonst SHALL im Kopf der Gebietsseite, auf der
Startseite und auf der Session-Seite eine neutrale Felsstruktur mit „Foto folgt“ erscheinen. In der
Gebietsliste gilt die Farbfläche mit Berg-Symbol (Spec `gebiete-routen`). Ein hochgeladenes Foto
SHALL immer Vorrang haben.

#### Scenario: Mitgeliefertes Gebietsfoto
- **WHEN** ein Gebiet ohne hochgeladenes Foto „Kampermauer“ im Namen trägt
- **THEN** zeigen Gebietsliste und Gebietsseite das mitgelieferte Foto der Kampermauer

#### Scenario: Kein Foto vorhanden
- **WHEN** ein Gebiet weder ein hochgeladenes noch ein mitgeliefertes Foto hat
- **THEN** zeigt der Kopf der Gebietsseite die neutrale Felsstruktur mit „Foto folgt“

#### Scenario: Foto lädt nicht
- **WHEN** das Foto eines Gebiets nicht geladen werden kann
- **THEN** erscheint stattdessen die neutrale Felsstruktur bzw. in der Gebietsliste die Farbfläche mit Berg-Symbol

### Requirement: Fotonachweise
Werden Fotos unter einer Creative-Commons-Lizenz verwendet, SHALL der Footer jeder Seite Urheber
und Lizenz mit Link zum Original nennen, solange das Foto verwendet wird.

#### Scenario: Footer
- **WHEN** ein Besucher den Footer einer beliebigen Seite ansieht
- **THEN** stehen dort die Nachweise aller verwendeten CC-Fotos mit Urheber, Lizenz und Link
