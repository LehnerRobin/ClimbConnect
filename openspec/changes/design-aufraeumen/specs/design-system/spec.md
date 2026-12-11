## ADDED Requirements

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
