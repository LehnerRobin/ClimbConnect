# Roadmap – ClimbConnect

Stand: 16.12.2026 · Live: https://climbconnect.duckdns.org

Diese Datei beschreibt, was bereits umgesetzt ist und was als Nächstes kommt.
Die Meilensteine aus Benutzersicht stehen in [meilensteine.md](meilensteine.md).
Der tagesaktuelle Stand jeder Aufgabe steht auf dem
[Project Board](https://github.com/users/LehnerRobin/projects/4), erledigte Sprints im
[Sprint-Archiv](https://github.com/users/LehnerRobin/projects/5).

---

## Meilensteine – Stand

| # | Meilenstein | Stand |
|---|---|---|
| 1 | Die App läuft und ich kann mich anmelden (live deployed) | ✅ live auf Oracle Cloud, Registrierung mit E-Mail-Bestätigung, Login, Passwort vergessen, Profil mit Gradskala |
| 2 | Klettergebiete und Routen nachschlagen | ✅ Gebietsliste mit Besucherandrang, Wetterkarte, Gebiets-Explorer, Sektoren mit Sonnenzeiten, Topos, Routensuche mit Filtern, Grade in drei Skalen |
| 3 | Gebiete, Sektoren und Routen sind gepflegt | ✅ Admin-Bereich (auch am Handy), Topo-Editor, Gebietsbild-Upload, Kennzahlen-Übersicht, mehrere Admins |
| 4 | Kletterfortschritt dokumentieren | ✅ Begehungen mit Status, Begehungsart, Versuchen, subjektivem Grad; öffentliche Profile; „zuletzt geklettert“ pro Route |
| 5 | Verbesserung über Zeit sehen | ✅ Grad-Entwicklung pro Klettertag (Ø und Peak), Grad-Pyramide, offene Projekte, Lieblingsgebiet |
| 6 | Informationen zu Routen und Gebieten teilen | ✅ geprüfte Safety-Reports mit Schweregrad, Feedback ans Team statt öffentlicher Kommentare |
| 7 | Kletterpartner finden | ✅ Sessions erstellen, beitreten, austreten; Kalender; Pinnwand mit Melden; laufende Sessions mit Auschecken; Ø-Grad der Gruppe |

Alle Meilensteine sind funktional erfüllt. Die weitere Arbeit betrifft vor allem das
Design (Feedback Professor) und Feinschliff.

---

## Arbeitsweise (seit 04.12.2026, Feedback Professor)

- **Board** mit Spalten Sprint Backlog (User Storys) → Next Sprint → Current Sprint →
  To Do (Tasks/Spikes) → In progress → In review → Done. Jede User Story hat Tasks als
  Sub-Issues (meist „OpenSpec-Vorschlag: …“ und „Umsetzung: …“).
- **OpenSpec:** Jede neue Funktion wird zuerst als Change in `openspec/changes/` geplant und
  vom Team freigegeben, dann umgesetzt und danach nach `openspec/specs/` archiviert
  (Details: [GIT_WORKFLOW.md](GIT_WORKFLOW.md)).
- **Git:** ein Feature-Branch und ein PR pro Aufgabe, gemergte Branches werden gelöscht.

---

## Sprint 3 (27.11.–17.12.2026) – Design (Feedback Professor)

| Story | Thema | SP | Stand |
|---|---|---|---|
| #453 | Design aufräumen: weniger Eyebrows, keine Notiz-Akzente, niedrigere Kopf-Fotos am Handy | 2 | PR #524 in Review |
| #495 | Gebietsliste kompakt | 3 | Plan freigegeben |
| #497 | Leere Zustände ohne „0“, mit nächster Aktion | 2 | Plan freigegeben |
| #505 | Barrierefreiheit: Kontrast und Mindestschriftgröße | 2 | Plan freigegeben |
| #503 | Gebietsbeschreibung am Handy mit „mehr lesen“ | 1 | Plan freigegeben |
| #504 | „+ Session planen“ auf der Sessions-Seite | 2 | Plan freigegeben |
| #506 | Eigener Tab-Titel pro Seite | 1 | Plan freigegeben |
| #507 | Lade-Platzhalter (Skeletons) | 2 | Plan freigegeben |
| #499 | Einheitlich „Session“ statt „Termin“ (inkl. Backend-Meldungen #543) | 1 | Plan freigegeben |
| #502 | Gebietsseite in Reitern | 5 | Plan freigegeben |

Reihenfolge: zuerst #453, dann die kleinen Changes; #499 und #502 zuletzt, weil sie die
meisten Dateien berühren. Umsetzung Frontend: Mohamed Attia.

---

## Backlog

| Story | Thema | SP |
|---|---|---|
| #501 | Footer ohne „bald“-Platzhalter | 2 |
| #328 | Andrang-Prognose: typische Wochentage pro Gebiet | 2 |
| #324 | Routenempfehlungen „Passt zu dir“ | 3 |
| #309 | Eigene Fotos von Gebieten und Wänden für die Topos | 3 |
| #389 | Ideensammlung 2 (noch nicht geplante Ideen) | – |

**Zurückgestellt:** #508 Dunkler Modus (5 SP) – erst, wenn das Hauptdesign passt und der
Professor zugestimmt hat (Entscheidung 16.12.2026).

---

## Erledigt

**Sprint 3 (27.11.–17.12.2026)**
- Nach dem Feedback des Professors am 04.12.: Board nach Vorlage und Sprint-Archiv (#392),
  OpenSpec eingeführt (#393), eine Schrift (Manrope) statt drei (#396), Branches
  aufgeräumt (#397)
- Passwort vergessen per E-Mail-Link (#433), Auffangnetz: Benachrichtigung bei Ausfall von
  Seite oder Mailversand (#423)
- Erschließer pro Gebiet (#318), Sonne oder Schatten pro Sektor (#323), „zuletzt geklettert“,
  Begehungen und Klassiker pro Route (#325), Admin-Dashboard mit Kennzahlen (#327),
  Admin-Bereich am Handy und Gebietsbild-Upload (#456)
- Karte: Seite scrollt mit Mausrad bzw. einem Finger (#496, #510), Gebiets-Explorer am Handy
  ohne überlappende Beschriftungen (#498)
- Geprüfte Safety-Reports (#224), laufende Sessions mit Auschecken (#242)
- Topos: Wandfotos, Anzeige und Editor (#306–#308), Bilder vor dem Upload verkleinern (#235)
- Grad-Entwicklung pro Klettertag (#253), Fotos vergrößern (#251), E-Mail-Bestätigung (#243),
  Favoriten im Backend (#181), Integrationstests (#203), Refactoring Backend (#199),
  Backups (#236)

**Sprint 2 (13.10.–26.11.2026)**
- Impressum und Datenschutz (#231), Schriften lokal (#291), Konto löschen (#232),
  Schutz gegen Passwort-Raten (#233), Routensuche (#227), Teilnehmer-Anzeige und
  „Send Dudes!“ (#228, #254)
- Feedback statt öffentlicher Kommentare (#244), Pinnwand bei Sessions (#245) mit
  Melden (#264), Session-Kalender (#230) und eigene Detailseite (#229), Routenfilter (#240),
  mehrere Admins (#237), Refactoring Frontend (#200)
- Neues Design „Kombi III“ (12.11.2026, #266–#269)

**Sprint 1 (bis 12.10.2026) und davor**
- Hosting auf Oracle Cloud (#183), Sicherheits- und Bugfixes (#186–#198), Lazy Loading
  (#184), CI mit Backend- und Frontend-Tests

---

## Danach

- Feinschliff anhand eines Testdurchlaufs nach dem Design-Sprint
- Dokumentation für die Diplomarbeit: Architektur und Entscheidungen (eigenes JWT statt
  Keycloak, SQLite statt PostgreSQL, Oracle Cloud statt Railway/LeoCloud, geprüfte
  Safety-Reports statt öffentlicher Kommentare, OpenSpec-Workflow)
- Präsentation mit der Live-Seite als Demo
