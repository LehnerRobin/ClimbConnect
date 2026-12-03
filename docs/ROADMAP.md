# Roadmap – ClimbConnect

Stand: 02.12.2026 (Sprint 3 läuft, Topos geplant, neues Design live) · Live: https://climbconnect.duckdns.org

Diese Datei beschreibt, was bereits umgesetzt ist und was als Nächstes kommt.
Die Meilensteine aus Benutzersicht stehen in [meilensteine.md](meilensteine.md),
die einzelnen Aufgaben als Issues im GitHub-Repo.

---

## Meilensteine – Stand

| # | Meilenstein | Stand |
|---|---|---|
| 1 | Die App läuft und ich kann mich anmelden (live deployed) | ✅ live (seit 12/2026 Oracle Cloud statt Railway), Registrierung, Login, Profil mit Gradskala |
| 2 | Klettergebiete und Routen nachschlagen | ✅ Gebietsliste mit Besucherandrang, Karte, Sektoren, Routen, Gebietssuche, Routensuche (Seite „Routen", #227), Grade in drei Skalen |
| 3 | Gebiete, Sektoren und Routen sind gepflegt | ✅ Admin-Bereich, Grad-Auswahl aus einer zentralen Grad-Tabelle, Community-Grad |
| 4 | Kletterfortschritt dokumentieren | ✅ Begehungen mit Status, Begehungsart, Versuchen, subjektivem Grad; öffentliche Profile |
| 5 | Verbesserung über Zeit sehen | ✅ Grad-Diagramm, Anzahl Routen, offene Projekte, Gebiet-Besuche, Lieblingsgebiet (meiste Besuche) |
| 6 | Informationen zu Routen und Gebieten teilen | ✅ Kommentare mit Foto, Safety-Reports mit Schweregrad – wird in Sprint 2 umgebaut (geprüfte Safety-Reports, Feedback statt öffentlicher Kommentare) |
| 7 | Kletterpartner finden | ✅ Termine erstellen, beitreten, austreten, bearbeiten; Ø-Grad der Gruppe |

Alle Meilensteine sind funktional erfüllt. Die weitere Arbeit betrifft Qualität,
Moderation und Feinschliff.

---

## Erledigt im Sprint bis 12.10.2026

GitHub-Meilenstein **„Sprint bis 12.10.2026"** – alle Issues erledigt, Meilenstein geschlossen.

- **Hosting:** Deployment auf Oracle Cloud (Always Free, Docker Compose + Caddy) mit Volumes für Datenbank und Bilder, Anleitung in
  [DEPLOYMENT.md](DEPLOYMENT.md) (#183)
- **Sicherheit:** Passwort-Hash und E-Mail nicht mehr über die API, DTO-Validierung,
  Upload-Prüfung am Dateiinhalt, eigener JWT-Key Pflicht, sicheres Admin-Passwort in
  Production (#186–#189, #214)
- **Bugs:** Löschen von Gebieten/Routen mit Kommentaren, Grad-Diagramm, Teilnehmerzahl,
  Umlaute, 20-Einträge-Grenze, Termin-Zeitzonen, Grad-Listen, toter Admin-Knopf
  (#190–#198)
- **Verbesserungen:** Endpoints für eigene und nächste Termine (#201), sichtbare
  Fehlermeldungen und zentrale Gradskala (#202), Lazy Loading – Start-Bundle von
  929 kB auf 373 kB (#184)
- **Statistik:** Gebiet-Besuche im Profil (verschiedene Klettertage pro Gebiet),
  Lieblingsgebiet = Gebiet mit den meisten Besuchen, bei Gleichstand alle (#179)
- **Tests:** manueller Testlauf mit aktualisierten Testfällen, Protokoll in
  `docs/tests/test-protocol-2026-10.md` (#180)
- **Infrastruktur:** Docker-Setup, CI mit Backend- und Frontend-Tests bei jedem Push/PR

---

## Neues Design – erledigt am 12.11.2026

Ganzes Frontend im neuen Design „Kombi III" (nur Aussehen, keine Funktionen geändert):

- **Startseite** mit Foto, animiertem Abendlicht (WebGL), Session-Ticket, Gebieten im
  Magazin-Stil und Polaroids am Seil (#266, PR #267)
- **Alle anderen Seiten** im selben Stil: Foto-Kopfbereich mit Papier-Riss
  (`app-page-band`), Glas-Menü, neuer Footer, Termine als Tickets, Karte mit eigenen
  Pins (#268, PR #269)
- **Gemeinsame Bausteine** in `frontend/src/design.css` und
  `frontend/src/app/shared/design-utils.ts`, Schriften Fraunces, Manrope und Caveat,
  Fotos von Unsplash in `frontend/src/assets/home/`

---

## Sprint 2 – läuft (bis 26.10.2026)

GitHub-Meilenstein **„Sprint 2"** – 13 Issues, 26 SP, davon 5 bereits erledigt (✅). Aufteilung: Frontend Mohamed Attia
(Ansichten, Admin, Suche) und Faru Hamid (Termine, Auth, Upload), Backend und alles
andere Robin Lehner.

**Recht & Sicherheit** (die Seite ist öffentlich)

| Issue | Thema | SP | Zuständig |
|---|---|---|---|
| ✅ #231 | Impressum und Datenschutzerklärung (Abstimmung mit Betreuer offen) | 2 | Robin, Mohamed |
| ✅ #291 | Schriften lokal statt von Google Fonts (Datenschutz) | 1 | Robin |
| ✅ #232 | Eigenes Konto löschen | 3 | Robin, Faru |
| ✅ #233 | Schutz gegen Passwort-Raten beim Login | 2 | Robin |
| ✅ #234 | Foto-Links nur auf eigene Uploads | 1 | Robin |
| ✅ #222 | Klare Meldungen bei Login und Registrierung | 2 | Robin, Mohamed |

**Bedienung**

| Issue | Thema | SP | Zuständig |
|---|---|---|---|
| ✅ #249 | Bei Flash und Onsight ist die Anzahl der Versuche fix 1 | 1 | Robin, Mohamed |
| ✅ #250 | Subjektive Gradeinschätzung nur in der eigenen Skala (doppelte Werte mit franz. Grad) | 2 | Mohamed |
| ✅ #227 | Routensuche im Frontend (Lücke Meilenstein 2) | 3 | Mohamed |
| ✅ #247 | Gebietsname auf der Karte (am Handy dauerhaft sichtbar) | 1 | Mohamed |
| ✅ #248 | Favoriten auch auf der Gebietsseite und deutlicher erkennbar | 1 | Faru |

**Termine** (Reihenfolge: #228 → #254, #229)

| Issue | Thema | SP | Zuständig |
|---|---|---|---|
| ✅ #228 | Teilnehmer-Anzeige „2/4 Dudes“ überall, Standard Min. 2 und Open End | 3 | Robin, Faru |
| ✅ #254 | „Send Dudes!“-Hinweis, solange ein Termin unter dem Minimum ist; Ersteller tritt automatisch bei | 2 | Robin, Faru |
| #229 | Eigene Detailseite für Termine mit Link zum Gebiet | 3 | Faru |

---

## Sprint 3 – läuft

GitHub-Meilenstein **„Sprint 3"** – 15 Issues, 51 SP, davon 10 erledigt (✅).

| Issue | Thema | SP | Zuständig |
|---|---|---|---|
| ✅ #224 | Safety-Reports für Gebiet, Sektor und Route mit Freigabe durch den Admin: gemeinsame Karte „Sicherheitsmeldungen“ auf Gebiets- und Routenseite, Admin-Reiter „Reports“ mit Prüfen, Anpassen, Freigeben, Ablehnen, Behoben | 5 | Robin, Faru |
| ✅ #244 | Feedback-Knopf statt öffentlicher Kommentare | 3 | Robin, Mohamed |
| ✅ #223 | Admin verwaltet alle Termine: Reiter „Termine“ mit Filter nach Gebiet und Ersteller, Admin löscht Pinnwand-Beiträge | 3 | Robin, Mohamed |
| ✅ #230 | Termin-Kalender mit Anzahl der Leute pro Tag (nach #229), Seite „Termine“ | 5 | Robin, Faru |
| #251 | Fotos vergrößert im aktuellen Fenster öffnen | 2 | Faru |
| #253 | Grad-Entwicklung pro Klettertag: Durchschnitt und Peak-Grad mit Link zur Route | 5 | Robin, Faru |
| ✅ #245 | Pinnwand beim Termin mit automatischer Aktualisierung (nach #229) | 3 | Robin, Faru |
| ✅ #239 | Gebietsliste zeigt Leute der nächsten 7 Tage (ab morgen) – aus dem Backlog nachgezogen | 2 | Robin, Mohamed |
| ✅ #240 | Routen nach Grad (von–bis), Stil und Länge filtern, Filter bleiben beim Zurücknavigieren – aus dem Backlog nachgezogen | 3 | Robin, Mohamed |
| ✅ #237 | Mehrere Admins: Reiter „Benutzer“, Admin-Rechte vergeben und entziehen, letzter Admin bleibt – aus dem Backlog nachgezogen | 3 | Robin, Mohamed |
| ✅ #235 | Bilder vor dem Upload verkleinern (lange Seite max. 2000 px, JPEG 85 %), GPS- und andere EXIF-Daten entfernen – Voraussetzung für Topos | 3 | Robin |
| ✅ #306 | Topos: Wandfotos pro Sektor und Routenlinie (Backend) | 3 | Robin |
| #307 | Topos: Wandfoto mit eingezeichneten Routen anzeigen | 3 | Mohamed |
| #308 | Topos: Editor zum Einzeichnen der Routenlinien (Admin) | 5 | Faru |
| #309 | Eigene Fotos von Gebieten und Wänden machen | 3 | Team |

> **Topos (entschieden am 02.12.2026):** Wandfotos sind eigene Fotos, pro Sektor eines oder
> mehrere. Auf dem Foto steht am Einstieg nur der Grad, der Community-Grad grau daneben, am
> Ende ein Umlenker-Symbol; der Routenname steht in Liste und Detailseite. Den Verlauf zeichnet
> Claude anhand des Kletterführers als Punkte (0–1, relativ zur Bildgröße) vor, im Editor wird
> jede Linie geprüft und korrigiert. Kein KI-Knopf in der App. Reihenfolge: #235 → #306 →
> #307 und #308 parallel → #224.

> **Sicherheit (#237):** Die Rolle wird bei jeder Anfrage aus der Datenbank gelesen, nicht
> nur aus dem 24 Stunden gültigen Token. Entzogene Admin-Rechte wirken dadurch sofort, und
> Tokens gelöschter Konten werden abgelehnt.

**Nachträge aus der Code-Prüfung des Terminkalenders (26.11.2026)** – alle erledigt:
Zeitraum-Endpoint `GET /api/appointments?from=&to=` (#298), schnelles Blättern zeigt
richtigen Monat (#295), Screenreader-Text der Rand-Tage (#296), Tests für den Kalender
(#297), CSS-Budget der Startseite (#299), `rootDir` in `tsconfig.spec.json` (#301).

> **Konzept für Rückmeldungen (entschieden am 11.10.2026):**
> - **Safety-Reports** zu Gebiet, Sektor oder Route werden vom Team geprüft, bei Bedarf
>   angepasst und erst dann als Warnung angezeigt (#224).
> - **Öffentliche Kommentare entfallen.** Die Kommentarfunktion wird zu einem
>   Feedback-Knopf, dessen Einträge nur das Team sieht (#244).
> - **Absprachen** laufen über eine **Pinnwand beim Termin**, die nur Teilnehmer sehen
>   und die sich automatisch aktualisiert (#245). Keine Privat- oder Direktnachrichten,
>   kein Live-Chat.
>
> **Datenschutz bei der Pinnwand (entschieden am 12.10.2026):**
> - Beiträge werden **wirklich gelöscht** – mit dem Termin oder durch den Verfasser –
>   und nirgends zusätzlich aufbewahrt (Datenminimierung, Speicherbegrenzung).
> - Ausnahme: Wird ein Beitrag **gemeldet** (#264, Backlog), bleibt der Pinnwand-Verlauf
>   dieses Termins als „Fall" für den Admin erhalten, damit er die Meldung im Kontext
>   beurteilen kann. Weitere Meldungen ergänzen nur fehlende Beiträge (keine doppelten
>   Kopien). Der Fall wird 30 Tage nach der letzten Meldung gelöscht.
> - Beides kommt in die Datenschutzerklärung (#231).
>
> `docs/meilensteine.md` (Meilenstein 6 und 7) und `docs/pitch.md` sind bereits an dieses
> Konzept angepasst.

---

## Backlog

GitHub-Meilenstein **„Backlog"** – wird bei der nächsten Sprintplanung priorisiert.

| Issue | Thema | SP |
|---|---|---|
| #203 | Integrationstests für Termine, Kommentare, Reports, Upload, Statistik | 8 |
| #199 | Refactoring: doppelten Code im Backend zusammenführen | 5 |
| ✅ #200 | Refactoring: doppelten Code, CSS und toten Code im Frontend aufräumen (kein `any` mehr im Frontend-Code) | 5 |
| #181 | Favoriten im Backend speichern statt im Browser | 5 |
| #242 | Laufende Termine hervorheben, auschecken, am Tagesende löschen – besuchte Sessions bleiben im Profil | 8 |
| ✅ #264 | Pinnwand-Beiträge melden, Verlauf 30 Tage für den Admin aufbewahren (nach #245) | 5 |
| #243 | E-Mail-Adresse bei der Registrierung überprüfen (Bestätigungs-Link) | 5 |
| #236 | Backups der Datenbank (Download-Knopf im Admin ✅, tägliches Backup-Skript deploy/oracle/backup.sh) | 2 |
| ✅ #238 | Bilder löschen, wenn Inhalte gelöscht werden | 2 |
| #241 | Ideen-Sammlung (Gebietsinfos, Wetter, .ics-Export, Grad-Pyramide, …) | 1 |

Neue Features bringen ihre eigenen Tests mit; #203 schließt die Lücken bei bestehenden
Endpoints.

---

## Danach

- Feinschliff anhand des Testprotokolls (`docs/tests/test-protocol-2026-10.md`)
- Dokumentation für die Diplomarbeit: Architektur und Entscheidungen (eigenes JWT statt
  Keycloak, SQLite statt PostgreSQL, Oracle Cloud statt Railway (Kosten), geprüfte Safety-Reports statt öffentlicher
  Kommentare)
- Präsentation mit der Live-Seite als Demo
