# Design

## Context

Begehungen stehen in `Progresses` (je User und Route ein Eintrag mit `Status` und `Date`). Die Routenendpunkte bauen ihre Antwort als anonyme Objekte; `GET /api/sectors/{id}/routes` holt bereits Zusatzinfos (Warnungen) per Hilfsabfrage für alle Routen auf einmal. Öffentliche Profile zeigen schon heute letzte Begehungen (Gebiet + Grad) – Begehungsdaten gelten im Projekt also nicht als geheim, Namen an Routen aber sollen nicht erscheinen.

## Goals / Non-Goals

**Goals:**
- Eine Abfrage pro Liste (kein N+1)
- Eine gemeinsame Definition „geschaffte Begehung“ für alle drei Stellen

**Non-Goals:**
- Kein Zwischenspeichern der Zahlen in der Route-Tabelle (keine Migration, keine Synchronisationsfehler)

## Decisions

1. **Gemeinsame Hilfsfunktion `AscentStatsAsync(db, routeIds)`** liefert `Dictionary<routeId, (Count, LastDate)>` mit einer gruppierten Abfrage über `Progresses` mit Status in {Rotpunkt, Flash, Onsight}. Genutzt von Detail, Sektorliste und Klassikern.
   *Alternative:* Zähler-Spalten an `Route` – schneller, aber muss bei jedem Logbuch-Ändern/Löschen (auch beim Konto-Löschen) mitgepflegt werden.
2. **„Beliebt“ wird im Backend berechnet** (`popular: bool` in der Sektorliste) – reine Funktion `PopularRouteIds(stats, max 3, min 3)` mit eigenem Unit-Test; das Frontend zeigt nur an.
3. **Klassiker als eigener Endpoint `GET /api/areas/{id}/classics?scale=`** statt Feld in `GET /api/areas/{id}`: die Gebietsdetail-Antwort bleibt schlank und unabhängig von der Skala.
4. **Schwellen fest im Code** (3 Routen, mindestens 3 Begehungen) als Konstanten – bei wenigen Nutzern soll eine einzelne Begehung keine Route „beliebt“ machen.
5. **Frontend:** `route-badges` bekommt ein optionales `popular`-Abzeichen (★ „beliebt“ mit Alternativtext); `route-detail` zeigt eine Zeile unter dem Grad; `area-detail` lädt die Klassiker parallel zu den Sektoren und blendet den Abschnitt ohne Daten aus. Datum im Format `dd.MM.yyyy`.

## Risks / Trade-offs

- [Bei einer einzigen Begehung lässt sich mit Datum + öffentlichem Profil erraten, wer es war] → Profile zeigen diese Information ohnehin; an der Route steht kein Name. Akzeptiert.
- [Beispieldaten erzeugen „beliebt“-Markierungen, die es real nicht gibt] → verschwinden mit „Beispieldaten entfernen“.
- [Zusätzliche Abfrage pro Sektorliste] → eine gruppierte Abfrage mit Index auf `RouteId`; bei unserer Datenmenge vernachlässigbar.
