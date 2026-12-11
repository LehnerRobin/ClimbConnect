# Design

## Context

Die Daten sind alle vorhanden (siehe proposal.md – Why), aber verteilt: Begehungen in `Progresses`, laufende Sessions in `Appointments`/`AppointmentUsers`, vergangene Sessions nur noch als Kopie je Teilnehmer in `ClimbingSessions` (der Termin selbst wird nach seinem Tag gelöscht, #242). Topo-Linien stehen als `TopoLine` an der Route. Chart.js wird bereits im Profil (Grad-Diagramm) verwendet. Die Datenmenge ist klein (SQLite, wenige hundert Nutzer).

## Goals / Non-Goals

**Goals:**
- Ein einziger Request liefert alles für die Übersicht
- Ehrliche Monatszahlen auch für bereits aufgeräumte Sessions
- Übersicht als eigene Komponente, damit `admin.component` nicht weiter wächst

**Non-Goals:**
- Kein Caching, keine vorberechneten Statistik-Tabellen
- Keine Zeitraumauswahl, kein Export

## Decisions

1. **Ein Endpoint `GET /api/admin/stats`, Aggregation in C#.**
   Zählungen (`CountAsync`) direkt in SQL; für die Monatsreihen werden nur die Zeitstempel der letzten 12 Monate geladen und in C# nach Wiener Kalendermonat gruppiert.
   *Alternative:* Gruppieren in SQL – SQLite/EF übersetzt Zeitzonen-Umrechnung nicht sauber; bei unserer Datenmenge ist das Laden der Zeitstempel billig.
2. **Monatsreihe immer 12 Einträge** (`yyyy-MM`, ältester zuerst), mit 0 aufgefüllt – vom Backend, damit Frontend und Tests einfach bleiben. Eine reine Hilfsfunktion (Monatsschlüssel + Auffüllen) wird separat getestet.
3. **Sessions pro Monat** = laufende Termine (nach `Date`) + vergangene Sessions aus `ClimbingSessions`, gruppiert nach `AppointmentId` (eine Kopie je Teilnehmer → einmal zählen, Teilnehmerzahl = `ParticipantCount`). Termine, die noch existieren, und archivierte Kopien überschneiden sich nicht, weil der Termin beim Archivieren gelöscht wird.
   *Alternative:* neue Tabelle für Session-Statistik – unnötige Migration.
4. **Monatszuordnung:** Benutzer nach `CreatedAtUtc`, Begehungen nach Begehungsdatum (`Date`), Sessions nach Termindatum.
5. **Offene Arbeit:** Reports mit Status „wartend“, alle bestehenden Moderationsfälle (erledigte werden gelöscht), Feedback mit `IsRead == false`.
6. **Frontend:** neue Komponente `admin-overview` im Ordner `admin/`, Reiter `overview` wird Standard (`tab` ohne Wert → `overview`). Diagramme mit Chart.js (Balken), Farben aus dem Design-System. Kacheln für offene Arbeit rufen `setTab(...)` des Elternteils über ein Output-Event auf.
7. **Antwort-DTO** als `record` mit klaren Namen (`Totals`, `Monthly`, `TopRoutes`, `TopAreas`, `OpenWork`, `Topos`); Top-Listen enthalten nur `Id`, `Name`, `Count` (+ Gebietsname bei Routen).

## Risks / Trade-offs

- [Kleine Zahlen könnten Rückschlüsse auf Personen zulassen, z. B. „1 neuer Benutzer im März“] → nur für Admins sichtbar, die die Benutzerliste ohnehin sehen; keine Namen in der Antwort.
- [Begehungsdatum vs. Erfassungsdatum unterscheiden sich bei nachgetragenen Begehungen] → Begehungsdatum bevorzugen, im UI als „Begehungen pro Monat“ beschriften.
- [Beispieldaten verfälschen die Zahlen] → werden gezählt wie echte Daten; vor der Präsentation können sie über „Beispieldaten entfernen“ gelöscht werden.
- [Laufzeit wächst mit den Daten] → Monatsreihen laden nur 12 Monate; bei Bedarf später Cache.
