# Proposal

## Why

Solange es wenig Aktivität gibt, zeigt die App an vielen Stellen große Nullen und „noch nichts“-Texte: Im Startbild steht als Erstes **„Noch keine Termine“**, „Die Community in Zahlen“ zeigt **„0 Routen“**, jede Gebietskarte **„0 heute“** und „0 Termine heute“, die Statistikzeile der Gebietsliste „0 Besucher heute / 0 Termine heute“, der Kopf jeder Gebietsseite **„0 Termine“**. Das wirkt leer und unfertig, und Besucher:innen erfahren nicht, was sie tun können (Issue #497).

## What Changes

- **Nullwerte ausblenden statt „0“ zeigen**: Badges und Chips wie „0 heute“, „0 Sessions heute“, „0 Sessions“ (Gebietskopf), „0 Besucher heute“ erscheinen nur, wenn der Wert größer als 0 ist.
- **„Die Community in Zahlen“** zeigt nur Kennzahlen, die größer als 0 sind; ist keine übrig, entfällt der Abschnitt.
- **Leere Kästen bekommen eine nächste Aktion** statt nur Text, z. B. Startbild: „Noch keine Session geplant“ + Knopf „Erste Session planen →“; Sessions-Liste eines Gebiets ohne Sessions: „Plane die erste Session hier“.
- **Einheitlicher Baustein für leere Zustände** in `shared/` (Symbol, ein Satz, optional ein Knopf), eingesetzt auf Startseite, Gebietsliste, Gebietsseite und Sessions-Seite.
- „noch keine Routen“ wird neutraler: **„Routen folgen“**.

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung, keine erfundenen Zahlen oder Beispieldaten
- Routen selbst einpflegen (Robin) – erst dann verschwindet „Routen folgen“
- Die Kartengestaltung der Gebietsliste (→ `gebietsliste-kompakt`, #495); dieser Change legt nur fest, dass Null-Chips dort nicht erscheinen
- Begriff „Termin“ → „Session“ allgemein (→ `begriff-session`, #499); neue Texte hier verwenden bereits „Session“

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `design-system`: neue Anforderungen für das Ausblenden von Nullwerten und einheitliche leere Zustände mit nächster Aktion

## Impact

- Frontend: neuer Baustein `shared/empty-state.component.ts` (+ Spec); `features/home/home-page.component.*`, `features/areas/areas-page.component.*`, `features/areas/area-detail.component.*`, `features/appointments/appointments-page.component.*`; Tests
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Überschneidung mit #495 (Gebietskarten), #504 („+ Session planen“ – Ziel der neuen Knöpfe), #499 (Begriffe) und `design-aufraeumen` (#455) in denselben Templates
- Issue: #497
