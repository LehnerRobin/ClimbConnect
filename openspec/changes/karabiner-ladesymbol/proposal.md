# Proposal

## Why

Bei kurzen Aktionen wie Speichern, Hochladen oder Anmelden sieht man in der App heute sehr Unterschiedliches: mal den Text „Wird gespeichert...“, mal „Bitte warten...“, mal „Speichere …“ – und bei **Anmelden, Registrieren, Profil speichern und Passwort ändern gar nichts**. Dort kann man auch doppelt klicken und die Anfrage zweimal schicken. Robin hat sich dafür ein Lade-Symbol gewünscht, das zum Klettern passt: einen **drehenden Karabiner** (Issue #551, Vorschlag #552).

Abgrenzung: Lädt eine **Seite oder Liste**, bleiben die grauen Lade-Platzhalter (#507). Der Karabiner ist für **Aktionen**, für die es kein Layout zum Vorzeichnen gibt.

## What Changes

- Neuer gemeinsamer Baustein **Karabiner-Lade-Symbol** in `shared/`: kleiner Karabiner als SVG, der sich dreht, in der Textfarbe des Knopfs.
- **In Knöpfen während der Anfrage:** Karabiner vor einem kurzen Text („Speichert …“, „Lädt hoch …“, „Meldet an …“), der Knopf ist **gesperrt**, damit kein Doppelklick passiert, und behält seine Breite.
- Eingesetzt bei den Aktionen aus #551:
  - Begehung eintragen, Session planen / bearbeiten
  - Anmelden, Registrieren, Passwort vergessen, neues Passwort setzen
  - Konto-Einstellungen: Profil speichern, Passwort ändern
  - Session beitreten, austreten, auschecken
  - Foto-Uploads: Safety-Report, Gebietsbild und Topo-Wandfoto (Admin)
- **Screenreader** hören, was passiert („wird gespeichert“), über eine Statusmeldung.
- **Weniger Bewegung:** Bei der Systemeinstellung „weniger Bewegung“ dreht sich der Karabiner nicht, er bleibt ruhig stehen.
- Farben nur über Design-Tokens bzw. die Textfarbe des Knopfs (passt später zum Dunklen Modus #508).

**Nicht Teil dieser Änderung:**
- Seiten- und Listen-Ladezustände – bleiben graue Platzhalter (#507)
- Pinnwand „Posten“, Feedback- und Melde-Dialog („Wird gesendet …“) und die übrigen Admin-Knöpfe – können den Baustein später nutzen, eigene Issues
- Keine Änderung am Backend, an Ladezeiten oder an Fehlermeldungen
- Kein Vollbild-Ladebildschirm, kein Fortschrittsbalken beim Upload

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderung „Lade-Symbol bei Aktionen“ – laufende Aktionen zeigen den Karabiner, der Knopf ist gesperrt, Screenreader und „weniger Bewegung“ werden berücksichtigt

## Impact

- **Frontend:** neuer Baustein `shared/carabiner-spinner.component.ts`; Knöpfe in `progress-form`, `appointment-form`, `appointment-detail`, `login`, `register`, `forgot-password`, `reset-password`, `user-profile`, `safety-reports`, `admin` (Gebietsbild) und `topo-editor`
- `login`, `register` und `user-profile` bekommen erstmals einen „läuft gerade“-Zustand (heute fehlt er ganz)
- Tests in den bestehenden Komponenten-Specs plus ein Spec für den Baustein
- **Backend:** keine Änderung
