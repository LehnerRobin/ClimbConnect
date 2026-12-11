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
