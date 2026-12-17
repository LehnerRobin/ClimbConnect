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

### Requirement: Sparsame Eyebrows
Unterseiten SHALL höchstens eine kleine Großbuchstaben-Überschrift („Eyebrow“) haben, und zwar im Kopfbereich als Ortsangabe. Abschnittsüberschriften im Inhalt SHALL NOT von einer Eyebrow begleitet werden. Die Startseite ist davon ausgenommen.

#### Scenario: Gebietsseite
- **WHEN** ein Besucher eine Gebietsseite öffnet
- **THEN** gibt es höchstens eine Eyebrow im Kopfbereich, und Abschnitte wie „Sektoren & Routen“ oder „Kommende Termine“ beginnen direkt mit ihrer Überschrift

#### Scenario: Profil
- **WHEN** ein User sein Profil öffnet
- **THEN** stehen Abschnitte wie Statistik, Fortschritt, Sessions und Einstellungen ohne Eyebrow darüber

### Requirement: Keine Notiz-Akzente auf Unterseiten
Unterseiten SHALL keine farbig hervorgehobenen „Notiz“-Texte als Stilmittel verwenden; Hinweise SHALL als normaler Text in der Typografie-Skala erscheinen.

#### Scenario: Begehung eintragen
- **WHEN** ein User das Formular „Begehung eintragen“ öffnet
- **THEN** erscheint die Hilfe zu den Begehungsarten als normaler Text mit Überschrift, nicht als türkise Notiz

### Requirement: Niedriger Kopfbereich am Handy
Auf Bildschirmen bis 900 px Breite SHALL der Kopfbereich (Foto mit Titel) einer Unterseite höchstens 45 % der Bildschirmhöhe einnehmen, sofern sein Inhalt (Titel, Kurzinfo, Knöpfe) das zulässt. Der Hauptinhalt SHALL auf einem 390 × 844 px großen Bildschirm ohne Scrollen sichtbar beginnen.

#### Scenario: Gebietsliste am Handy
- **WHEN** die Seite „Gebiete“ auf einem 390 × 844 px großen Bildschirm geöffnet wird
- **THEN** ist der Kopfbereich höchstens 380 px hoch und der Anfang der Gebietsliste ohne Scrollen sichtbar

#### Scenario: Login am Handy
- **WHEN** die Login-Seite auf einem 390 × 844 px großen Bildschirm geöffnet wird
- **THEN** ist das Login-Formular ohne Scrollen zu sehen

#### Scenario: PC bleibt großzügig
- **WHEN** eine Unterseite auf einem 1440 px breiten Bildschirm geöffnet wird
- **THEN** behält der Kopfbereich seine bisherige Höhe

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

### Requirement: Keine Null-Anzeigen
Zähler-Badges und Kennzahlen (Besucher heute, Sessions heute, Sessions und Sektoren eines Gebiets, Leute in den nächsten 7 Tagen) SHALL nur angezeigt werden, wenn ihr Wert größer als 0 ist. Ein Abschnitt, in dem dadurch keine Kennzahl übrig bleibt, SHALL ausgeblendet werden.

#### Scenario: Gebietskarte ohne Besucher
- **WHEN** ein Gebiet heute keine Besucher und keine Sessions hat
- **THEN** zeigt seine Karte in der Gebietsliste weder „0 heute“ noch „0 Sessions heute“

#### Scenario: Gebiet mit Besuchern
- **WHEN** heute 3 Leute in ein Gebiet kommen
- **THEN** zeigt seine Karte „3 heute“

#### Scenario: Kopfzeile der Gebietsliste
- **WHEN** heute niemand in ein Gebiet kommt und in den nächsten 7 Tagen niemand geplant hat
- **THEN** zeigt der Kopf der Gebietsliste nur die Anzahl der Gebiete, ohne „0 Besucher heute“ oder „0 Leute in den nächsten 7 Tagen“

### Requirement: Leere Zustände mit nächster Aktion
Bereiche ohne Inhalt auf Startseite, Gebietsliste, Gebietsseite und Sessions-Seite SHALL einen einheitlich gestalteten Hinweis (Symbol, ein Satz) zeigen und, wo es eine sinnvolle nächste Aktion gibt, einen Knopf dazu.

#### Scenario: Startbild ohne Sessions
- **WHEN** die Startseite geladen wird und keine Session geplant ist
- **THEN** zeigt das Startbild „Noch keine Session geplant“ und einen Knopf „Erste Session planen“

#### Scenario: Gebiet ohne Sessions
- **WHEN** die Gebietsseite eines Gebiets ohne geplante Sessions geöffnet wird
- **THEN** zeigt der Sessions-Bereich einen Hinweis mit Knopf, um hier eine Session zu planen

#### Scenario: Gebiet ohne Routen
- **WHEN** ein Gebiet noch keine Routen hat
- **THEN** steht dort „Routen folgen“ statt „noch keine Routen“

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
