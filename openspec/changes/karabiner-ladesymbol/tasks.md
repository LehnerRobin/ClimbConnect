# Tasks

## 1. Baustein

- [x] 1.1 `shared/carabiner-spinner.component.ts`: Karabiner-SVG mit `currentColor`, Drehung per CSS, `aria-hidden` am Symbol, unsichtbare Statusmeldung (`role="status"`) mit Eingang `label`, keine Drehung bei „weniger Bewegung“ – Spec: Symbol ist `aria-hidden`, Statusmeldung enthält den Text, Farbe folgt der Elternfarbe

## 2. Formulare (Speichern)

- [x] 2.1 Begehung eintragen (`progress-form`) und Session planen/bearbeiten (`appointment-form`): Karabiner + „Speichert …“ statt „Wird gespeichert...“ – Test: während der Anfrage Karabiner sichtbar und Knopf gesperrt, nach Fehler wieder klickbar
- [x] 2.2 Konto-Einstellungen (`user-profile`): neues Flag für „Profil speichern“ und „Passwort ändern“, Karabiner + „Speichert …“ – Test: Knopf gesperrt, nur eine Anfrage bei zwei Klicks, nach Fehler wieder klickbar

## 3. Anmeldung

- [x] 3.1 Anmelden (`login`) und Registrieren (`register`): neues Flag, Karabiner + „Meldet an …“ bzw. „Erstellt Konto …“ – Test: zweiter Klick/Enter während der Anfrage schickt nichts, nach 401 wieder klickbar
- [x] 3.2 Passwort vergessen und neues Passwort setzen (`forgot-password`, `reset-password`): Karabiner + „Sendet …“ bzw. „Speichert …“ – bestehende Specs erweitert: Karabiner sichtbar während der Anfrage

## 4. Sessions und Uploads

- [x] 4.1 Session beitreten, austreten, auschecken (`appointment-detail`): Karabiner + „Speichert …“ statt „Bitte warten...“, Statusmeldung „wird gespeichert“ – Test: Karabiner sichtbar, Knopf gesperrt
- [ ] 4.2 Foto-Uploads: Safety-Report (`safety-reports`), Gebietsbild (`admin`) und Topo-Wandfoto (`topo-editor`): Karabiner + „Lädt hoch …“ bzw. „Sendet …“, nur Anzeige getauscht – Test für Safety-Report; Admin-Knöpfe im Browser geprüft

## 5. Abschluss

- [x] 5.1 Im Browser mit gedrosseltem Netz (DevTools „Slow 4G“) Anmelden, Begehung eintragen und Session beitreten geprüft: Karabiner dreht sich, Knopf springt nicht in der Breite, bei „weniger Bewegung“ steht er still; Tests grün (Backend + Frontend) und lokal im Browser geprüft (PC + Handy)
  - Live geprüft (Mohamed, 17.12.2026): Anmelden, Session beitreten/austreten passen. Begehung eintragen live noch nicht möglich (keine Routen) – im Test abgedeckt; nach dem Einpflegen der Routen über die Routenseite nachprüfen

## Workflow follow-up

- Nach Freigabe: `/openspec-apply-change karabiner-ladesymbol` (Issue #553)
- Nach dem Merge: Change archivieren (`/openspec-archive-change`), #551/#552/#553 schließen
