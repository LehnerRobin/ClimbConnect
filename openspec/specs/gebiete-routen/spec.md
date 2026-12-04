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
