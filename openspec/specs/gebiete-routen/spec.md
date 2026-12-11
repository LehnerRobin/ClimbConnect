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
