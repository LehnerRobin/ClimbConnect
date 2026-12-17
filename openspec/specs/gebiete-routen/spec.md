# gebiete-routen Specification

## Purpose
Klettergebiete in Oberösterreich mit Sektoren, Routen und Topos verwalten und anzeigen.

## Requirements

### Requirement: Hierarchie Gebiet, Sektor, Route
Das System SHALL Klettergebiete als Gebiet → Sektor → Route abbilden. Eine Route hat Name, Grad, Stil, Länge und Beschreibung.

#### Scenario: Gebiet mit Sektoren ansehen
- **WHEN** ein Besucher ein Gebiet öffnet
- **THEN** werden die Sektoren des Gebiets mit ihren Routen angezeigt

### Requirement: Nur Admins bearbeiten Stammdaten
Das System SHALL das Anlegen, Bearbeiten und Löschen von Gebieten, Sektoren und Routen nur Benutzern mit der Rolle `admin` erlauben.

#### Scenario: User versucht Route anzulegen
- **WHEN** ein Benutzer mit Rolle `user` eine Route anlegen will
- **THEN** antwortet die API mit 403 Forbidden

### Requirement: Gebietsliste mit Aktivität
Die Gebietsliste SHALL pro Gebiet Besucher von heute, laufende Sessions, eingetragene Begehungen und frühere Session-Teilnehmer liefern.

#### Scenario: Beliebte Gebiete auf der Startseite
- **WHEN** die Startseite geladen wird
- **THEN** zeigt sie höchstens 3 beliebte Gebiete, sortiert nach Besuchern jetzt, heute und Aktivität insgesamt

### Requirement: Gebiete auf der Karte
Gebiete mit Koordinaten SHALL auf einer Karte (OpenStreetMap) mit Wetter-Ampel angezeigt werden.

#### Scenario: Gebiet ohne Koordinaten
- **WHEN** ein Gebiet keine Koordinaten hat
- **THEN** fehlt es auf der Karte und ein Hinweis nennt die Anzahl fehlender Gebiete

### Requirement: Erschließer pro Gebiet
Das System SHALL pro Gebiet eine optionale Angabe der Erschließer (freier Text, höchstens 300 Zeichen) speichern, die nur Admins bearbeiten dürfen und die auf der Gebietsseite für alle sichtbar ist. Kletterführer werden nicht als Quelle angegeben.

#### Scenario: Gebiet mit Erschließern ansehen
- **WHEN** jemand ein Gebiet mit Erschließer-Angabe öffnet
- **THEN** steht klein unten auf der Gebietsseite „Erschlossen von: … – danke!“

#### Scenario: Gebiet ohne Erschließer
- **WHEN** ein Gebiet keine Erschließer-Angabe hat
- **THEN** wird keine solche Zeile angezeigt

#### Scenario: Admin trägt Erschließer ein
- **WHEN** ein Admin im Gebietsformular Erschließer einträgt und speichert
- **THEN** ist die Angabe sofort auf der Gebietsseite sichtbar
- **AND** eine leere Eingabe entfernt sie wieder

#### Scenario: Zu lange Angabe
- **WHEN** eine Angabe mit mehr als 300 Zeichen gespeichert werden soll
- **THEN** antwortet die API mit 400 und speichert nichts

#### Scenario: Import übernimmt die Erschließer
- **WHEN** das Import-Skript ein `topo.json` mit `area.developedBy` importiert und das Gebiet noch keine Angabe hat
- **THEN** wird sie am Gebiet gesetzt
- **AND** eine bereits vorhandene Angabe wird nicht überschrieben

### Requirement: Sonnenzeiten pro Sektor
Das System SHALL für Sektoren mit Ausrichtung (0–359 Grad) in einem Gebiet mit Koordinaten berechnen, in welchen Zeiträumen (österreichische Zeit) die Sonne an einem Tag auf die Wand scheint. Die Anzeige MUST als ungefähr gekennzeichnet sein und den Hinweis enthalten, dass Berge und Bäume nicht berücksichtigt sind.

#### Scenario: Sonnenzeiten für heute ansehen
- **WHEN** jemand einen Sektor mit Ausrichtung in einem Gebiet mit Koordinaten ansieht
- **THEN** zeigt die Seite die Sonnenzeiten für heute, z. B. „☀ ca. 12:30–19:00“, sowie zum Vergleich für den 21. Juni und den 21. Dezember
- **AND** den Hinweis „berechnet, ohne Berge und Bäume“

#### Scenario: Wand bekommt keine Sonne
- **WHEN** die Sonne an diesem Tag nie auf die Wand scheint (z. B. Nordwand im Winter)
- **THEN** zeigt die Seite „heute keine Sonne“

#### Scenario: Mehrere Zeiträume
- **WHEN** die Sonne an einem Tag zweimal auf die Wand scheint (z. B. Nordwand im Sommer morgens und abends)
- **THEN** werden beide Zeiträume angezeigt

#### Scenario: Ohne Ausrichtung oder Koordinaten
- **WHEN** der Sektor keine Ausrichtung hat oder das Gebiet keine Koordinaten
- **THEN** wird keine Sonnenzeit angezeigt und die API antwortet ohne Zeiträume

#### Scenario: Admin trägt Ausrichtung ein
- **WHEN** ein Admin im Sektorformular eine Himmelsrichtung oder Gradzahl wählt und speichert
- **THEN** wird die Ausrichtung in Grad gespeichert und die Sonnenzeiten erscheinen sofort
- **AND** Werte außerhalb von 0–359 lehnt die API mit 400 ab

### Requirement: Begehungen pro Route
Das System SHALL zu jeder Route die Anzahl der geschafften Begehungen (Status Rotpunkt, Flash oder Onsight) und das Datum der letzten solchen Begehung liefern – in der Routen-Detailansicht und in der Routenliste eines Sektors. Einträge mit Status Projekt MUST NOT mitgezählt werden. Die Angaben MUST ohne Anmeldung abrufbar sein und MUST NOT Namen oder Benutzer-IDs enthalten.

#### Scenario: Route mit Begehungen
- **WHEN** drei User eine Route als Rotpunkt eingetragen haben, die letzte am 03.11.2026
- **THEN** zeigt die Route „3× geklettert“ und „zuletzt am 03.11.2026“

#### Scenario: Projekt zählt nicht
- **WHEN** ein User eine Route nur als Projekt eingetragen hat
- **THEN** bleibt die Anzahl der Begehungen unverändert und das Datum der letzten Begehung ändert sich nicht

#### Scenario: Noch keine Begehung
- **WHEN** für eine Route keine geschaffte Begehung eingetragen ist
- **THEN** liefert das System die Anzahl 0 ohne Datum, und die Routenseite zeigt „Noch keine Begehung eingetragen“

#### Scenario: Gelöschter Logbuch-Eintrag
- **WHEN** ein User seinen Logbuch-Eintrag zu einer Route löscht
- **THEN** sinkt die Anzahl um 1 und das Datum der letzten Begehung ergibt sich aus den verbleibenden Einträgen

#### Scenario: Keine Personendaten
- **WHEN** jemand die Route ohne Anmeldung abruft
- **THEN** enthält die Antwort Anzahl und Datum, aber keinen Namen und keine Benutzer-ID

### Requirement: „Beliebt“-Markierung im Sektor
In der Routenliste eines Sektors SHALL das System die bis zu 3 Routen mit den meisten Begehungen als „beliebt“ kennzeichnen. Eine Route MUST mindestens 3 Begehungen haben, um als „beliebt“ zu gelten. Bei gleicher Anzahl MUST die Route mit der jüngeren letzten Begehung bevorzugt werden.

#### Scenario: Meistbegangene Routen werden markiert
- **WHEN** ein Sektor fünf Routen mit 9, 7, 5, 4 und 1 Begehungen hat
- **THEN** sind genau die Routen mit 9, 7 und 5 Begehungen als „beliebt“ markiert

#### Scenario: Zu wenige Begehungen
- **WHEN** keine Route eines Sektors mindestens 3 Begehungen hat
- **THEN** ist keine Route als „beliebt“ markiert

### Requirement: Klassiker eines Gebiets
Das System SHALL für jedes Gebiet die bis zu 3 Routen mit den meisten Begehungen (mindestens 3) als „Klassiker“ liefern, jeweils mit Name, Sektor, Grad in der gewünschten Skala und Anzahl Begehungen. Die Gebietsseite SHALL diese Klassiker mit Link zur Route anzeigen und den Abschnitt ausblenden, wenn es keine gibt.

#### Scenario: Gebiet mit Klassikern
- **WHEN** ein Gebiet Routen mit 12, 8, 6 und 3 Begehungen hat
- **THEN** zeigt die Gebietsseite die drei Routen mit 12, 8 und 6 Begehungen als Klassiker in dieser Reihenfolge

#### Scenario: Gebiet ohne Klassiker
- **WHEN** keine Route des Gebiets mindestens 3 Begehungen hat
- **THEN** erscheint auf der Gebietsseite kein Abschnitt „Klassiker“

#### Scenario: Unbekanntes Gebiet
- **WHEN** die Klassiker eines nicht existierenden Gebiets abgefragt werden
- **THEN** antwortet das System mit 404

### Requirement: Gebietsbeschreibung am Handy einklappbar
Auf schmalen Bildschirmen (bis 600 px Breite) SHALL die Gebietsbeschreibung im Kopfbereich der Gebietsseite zunächst auf 3 Zeilen gekürzt sein. Ist sie dadurch abgeschnitten, SHALL darunter ein Knopf „mehr lesen“ erscheinen, der den ganzen Text zeigt und danach „weniger“ heißt. Der Knopf SHALL Screenreadern melden, ob der Text auf- oder zugeklappt ist. Auf breiteren Bildschirmen SHALL die Beschreibung vollständig angezeigt werden, ohne Knopf.

#### Scenario: Lange Beschreibung am Handy
- **WHEN** die Gebietsseite eines Gebiets mit einer Beschreibung über mehr als 3 Zeilen auf einem 375 px breiten Bildschirm geöffnet wird
- **THEN** sind nur 3 Zeilen der Beschreibung sichtbar und darunter steht „mehr lesen“

#### Scenario: Aufklappen und wieder zuklappen
- **WHEN** die Benutzer:in auf „mehr lesen“ tippt
- **THEN** ist die ganze Beschreibung sichtbar und der Knopf heißt „weniger“
- **AND** ein Tipp auf „weniger“ kürzt die Beschreibung wieder auf 3 Zeilen

#### Scenario: Kurze Beschreibung
- **WHEN** die Beschreibung eines Gebiets in 3 Zeilen passt
- **THEN** wird kein Knopf angezeigt

#### Scenario: Großer Bildschirm
- **WHEN** die Gebietsseite auf einem 1366 px breiten Bildschirm geöffnet wird
- **THEN** ist die ganze Beschreibung sichtbar und es gibt keinen Knopf

#### Scenario: Inhalt im ersten Bildschirm
- **WHEN** die Gebietsseite „Steinbruch Dörnbach“ auf einem 375 × 812 px großen Bildschirm geöffnet wird
- **THEN** endet der Kopfbereich innerhalb des ersten Bildschirms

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

### Requirement: Gebietsseite in Reitern
Die Gebietsseite SHALL ihre Inhalte unter dem Kopfbereich in vier Reiter gliedern: „Übersicht“, „Routen“, „Sessions“ und „Anreise“. Es SHALL immer genau ein Reiter sichtbar sein. Der gewählte Reiter SHALL in der Adresse stehen (`?tab=uebersicht|routen|sessions|anreise`); ohne oder mit unbekannter Angabe SHALL „Übersicht“ gezeigt werden. Die Reiter SHALL per Tastatur (Pfeiltasten) bedienbar und für Screenreader als Reiter erkennbar sein.

#### Scenario: Reiter wechseln
- **WHEN** eine Benutzer:in auf der Gebietsseite „Anreise“ wählt
- **THEN** sind Zustieg, Parken und „Navigation starten“ sichtbar und die Routenlisten nicht
- **AND** die Adresse endet auf `?tab=anreise`

#### Scenario: Link teilen oder neu laden
- **WHEN** jemand `/areas/41?tab=sessions` öffnet
- **THEN** ist der Reiter „Sessions“ mit Kalender und kommenden Sessions gewählt

#### Scenario: Zurück-Taste
- **WHEN** eine Benutzer:in von „Übersicht“ zu „Routen“ wechselt und dann die Zurück-Taste des Browsers drückt
- **THEN** ist wieder „Übersicht“ gewählt

#### Scenario: Bestehender Sektoren-Link
- **WHEN** jemand von einer Session-Seite den Link zu den Sektoren des Gebiets (`/areas/41#sektoren`) öffnet
- **THEN** ist der Reiter „Routen“ gewählt und die Seite springt zu den Sektoren

#### Scenario: Handy
- **WHEN** die Gebietsseite auf einem 375 px breiten Bildschirm nach unten gescrollt wird
- **THEN** bleibt die Reiter-Leiste oben sichtbar und alle vier Reiter sind per Wischen erreichbar

#### Scenario: Unbekannter Reiter
- **WHEN** jemand `/areas/41?tab=xyz` öffnet
- **THEN** ist „Übersicht“ gewählt
