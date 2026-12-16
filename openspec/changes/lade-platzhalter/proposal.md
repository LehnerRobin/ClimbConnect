# Proposal

## Why

Während Daten laden, zeigt die App an 17 Stellen nur einen Text wie „Gebiete werden geladen...“ oder „Wird geladen…“, oft mit Drehkreisel. Sobald die Daten da sind, springt die Seite, weil der echte Inhalt plötzlich viel mehr Platz braucht. Das wirkt langsam und unfertig (Issue #507). Moderne Apps zeigen stattdessen graue Platzhalter in der Form des späteren Inhalts („Skeletons“).

## What Changes

- Neuer gemeinsamer Baustein **Lade-Platzhalter** in `shared/`: graue Flächen in Form von Karte, Listenzeile oder Textzeilen, mit sanftem Schimmer.
- Eingesetzt auf den **4 meistbesuchten Seiten** statt des Lade-Texts:
  - Gebietsliste (`/areas`): Raster aus Karten-Platzhaltern
  - Gebietsseite (`/areas/:id`): Kopf (Titel + Textzeilen) und Inhaltsbereich
  - Sessions-Seite (`/appointments`): Listenzeilen
  - Logbuch (`/logbook`): Statistik- und Listen-Platzhalter, solange Profil/Begehungen laden
- **Weniger Bewegung:** Bei der Systemeinstellung „weniger Bewegung“ schimmert nichts, die Flächen bleiben ruhig grau.
- **Screenreader** hören weiterhin „wird geladen“ (unsichtbarer Text, Lade-Bereich als `aria-busy`).

**Nicht Teil dieser Änderung:**
- Die übrigen Seiten mit Lade-Text (Routenseite, Session-Detail, Formulare, Profil anderer, Admin, Startseite) – können später denselben Baustein nutzen, eigene Issues
- Keine Änderung an Ladezeiten, Caching oder Backend
- Der Upload-Text „Wird hochgeladen…“ im Topo-Editor bleibt (das ist kein Seitenaufbau)

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderung für einheitliche Lade-Platzhalter auf den Hauptseiten

## Impact

- Frontend: neuer Baustein `shared/skeleton.component.ts` (+ Spec), Templates von `areas-page`, `area-detail`, `appointments-page`, `user-profile` (Logbuch-Ansicht), ggf. kleine Lade-Flags in deren `.ts`
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Überschneidung: `areas-page` wird auch von `gebietsliste-kompakt` (#495) geändert, `area-detail` von `beschreibung-einklappen` (#503) und `design-aufraeumen` (#455) – jeweils andere Stellen (Lade-Zweig statt Liste/Beschreibung/Eyebrow)
- Issue: #507
