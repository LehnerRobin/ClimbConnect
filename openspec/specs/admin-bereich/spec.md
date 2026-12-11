# admin-bereich Specification

## Purpose
Bedienung des Admin-Bereichs: Gebiete, Sektoren, Routen und Topos schnell und fehlerarm pflegen, fehlende Infos erkennen, Konten verwalten – am PC und am Handy.

## Requirements

### Requirement: Sichtbare Rückmeldung beim Speichern
Das System SHALL nach dem Speichern von Gebieten, Sektoren und Routen im Admin-Bereich Erfolg oder Fehler als Hinweis im Blickfeld anzeigen. Ein Fehler MUST zusätzlich direkt beim Formular stehen. Während des Speicherns MUST der Speichern-Knopf gesperrt sein.

#### Scenario: Speichern erfolgreich
- **WHEN** ein Admin ein Gebiet speichert
- **THEN** erscheint ein Erfolgshinweis als Toast und das Formular schließt sich

#### Scenario: Speichern fehlgeschlagen
- **WHEN** die API beim Speichern einen Fehler meldet
- **THEN** bleibt das Formular offen und die Fehlermeldung steht über den Speichern-Knöpfen und als Toast

#### Scenario: Kein Doppelklick
- **WHEN** ein Admin auf Speichern drückt
- **THEN** zeigt der Knopf „Speichere …“ und reagiert erst nach der Antwort wieder

### Requirement: Gebietsübersicht mit fehlenden Infos
Das System SHALL Admins eine Gebietsliste mit Suche, Sektor- und Routenanzahl sowie Hinweisen auf fehlende Infos (Standort, Sektoren, Zustieg, Erschließer, Bild) bieten. Der Endpunkt `GET /api/admin/areas/overview` MUST nur für Admins erreichbar sein.

#### Scenario: Gebiet suchen
- **WHEN** ein Admin „sand“ ins Suchfeld tippt
- **THEN** zeigt die Liste nur Gebiete, deren Name oder Ort „sand“ enthält

#### Scenario: Unvollständige Gebiete finden
- **WHEN** ein Admin „nur unvollständige“ wählt
- **THEN** zeigt die Liste nur Gebiete mit mindestens einem Hinweis, z. B. „📍 kein Standort“

#### Scenario: Kein Zugriff für normale User
- **WHEN** ein User ohne Admin-Rolle die Gebietsübersicht abruft
- **THEN** antwortet die API mit 403

### Requirement: Auswahl gilt für alle Reiter
Das System SHALL das gewählte Gebiet und den gewählten Sektor im Admin-Bereich für alle Reiter übernehmen und in der Adresse speichern, sodass Neu laden und direkte Links die Auswahl wiederherstellen.

#### Scenario: Reiter wechseln
- **WHEN** ein Admin im Reiter „Sektoren“ die Sandwand wählt und zu „Routen“ wechselt
- **THEN** ist dort die Sandwand bereits gewählt

#### Scenario: Direkter Link
- **WHEN** ein Admin `/admin?tab=routes&area=3&sector=5` öffnet
- **THEN** sind Gebiet 3 und Sektor 5 gewählt und die Routen geladen

### Requirement: Bearbeiten direkt von der Gebietsseite
Das System SHALL Admins auf der Gebietsseite einen Knopf „Bearbeiten“ und bei jedem Sektor einen Link „Sektor bearbeiten“ zeigen, die das passende Admin-Formular geöffnet anzeigen. Andere User MUST diese Elemente nicht sehen.

#### Scenario: Admin bearbeitet von der Gebietsseite
- **WHEN** ein Admin auf der Gebietsseite „Bearbeiten“ drückt
- **THEN** öffnet sich der Admin-Bereich mit dem Formular dieses Gebiets

#### Scenario: Normaler User
- **WHEN** ein User ohne Admin-Rolle die Gebietsseite öffnet
- **THEN** sieht er keinen Bearbeiten-Knopf

### Requirement: Übersichtlicher Admin-Kopf und Werkzeuge
Das System SHALL den Admin-Bereich mit schmalem Kopf, nach Inhalte, Community und Benutzer gruppierten Reitern und Zählern für offene Reports, ungelesenes Feedback und offene Pinnwand-Fälle anzeigen. Gefährliche Aktionen (Beispieldaten entfernen) MUST in einem eigenen Bereich „Werkzeuge“ am Ende stehen.

#### Scenario: Offene Aufgaben sehen
- **WHEN** es 2 ungelesene Feedbacks gibt
- **THEN** zeigt der Reiter „Feedback“ die Zahl 2

#### Scenario: Gefährliche Aktion
- **WHEN** ein Admin den Admin-Bereich öffnet
- **THEN** steht „Beispieldaten entfernen“ nicht über den Reitern, sondern im Bereich „Werkzeuge“

### Requirement: Übersichtliches Gebietsformular
Das System SHALL das Gebietsformular in Abschnitte gliedern und ein Feld anbieten, das eingefügte Koordinaten (z. B. aus Google Maps „47.8634, 13.8392“) in Breiten- und Längengrad übernimmt. Die Knöpfe Speichern und Abbrechen MUST beim Scrollen sichtbar bleiben.

#### Scenario: Koordinaten einfügen
- **WHEN** ein Admin „47.8634, 13.8392“ in „Koordinaten einfügen“ einfügt
- **THEN** stehen 47.8634 im Breitengrad und 13.8392 im Längengrad

#### Scenario: Koordinaten außerhalb Österreichs
- **WHEN** die eingefügten Koordinaten deutlich außerhalb Österreichs liegen
- **THEN** erscheint ein Warnhinweis, das Speichern bleibt möglich

### Requirement: Gebietsbild hochladen
Das System SHALL Admins erlauben, im Gebietsformular ein Foto hochzuladen, das als Gebietsbild gespeichert und angezeigt wird. Die Eingabe einer Bild-Adresse MUST weiter möglich sein.

#### Scenario: Foto hochladen
- **WHEN** ein Admin ein Foto auswählt und das Gebiet speichert
- **THEN** zeigt die Gebietsliste und -seite dieses Foto

### Requirement: Unbestätigte Konten erkennen und Bestätigung erneut senden
Das System SHALL in der Admin-Benutzerliste anzeigen, welche Konten ihre E-Mail noch nicht bestätigt haben, und Admins erlauben, die Bestätigungsmail erneut zu senden. Die Liste MUST weiterhin keine E-Mail-Adressen zeigen.

#### Scenario: Mail erneut senden
- **WHEN** ein Admin bei einem unbestätigten Konto „Bestätigungsmail erneut senden“ drückt
- **THEN** verschickt das System eine neue Bestätigungsmail und zeigt „Mail verschickt“

#### Scenario: Gerade erst gesendet
- **WHEN** die letzte Bestätigungsmail an dieses Konto weniger als 2 Minuten alt ist
- **THEN** antwortet die API mit 429 und einer verständlichen Meldung

#### Scenario: Bereits bestätigt
- **WHEN** das Konto schon bestätigt ist
- **THEN** antwortet die API mit 409
