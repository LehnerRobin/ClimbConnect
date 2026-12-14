# Proposal

## Why

Vor einem Klettertag will man wissen, ob eine Route noch geklettert wird – eine seit Jahren unbegangene Route kann verwachsen sein oder lose Griffe haben, eine oft begangene ist meist sauber und lohnend. Die Daten dafür stehen schon im Logbuch der User, werden aber nirgends gezeigt (Issue #325).

## What Changes

- Routen liefern zusätzlich **Anzahl Begehungen** und **Datum der letzten Begehung** – gezählt werden nur geschaffte Begehungen (Rotpunkt, Flash, Onsight), keine Projekte.
- **Routenseite:** „12× geklettert · zuletzt am 03.11.2026“ bzw. „Noch keine Begehung eingetragen“.
- **Routenlisten (Sektor auf der Gebietsseite):** Markierung **„beliebt“** für die bis zu 3 meistbegangenen Routen eines Sektors (ab 3 Begehungen).
- **Gebietsseite:** Abschnitt **„Klassiker“** mit den bis zu 3 meistbegangenen Routen des Gebiets (ab 3 Begehungen), mit Link zur Route.
- Nur Zahl und Datum – **keine Namen** von Personen.

**Nicht Teil dieser Änderung:**
- Keine Liste, *wer* eine Route geklettert hat
- Keine Bewertung/Sterne für Routen und keine Änderung am Community-Grad
- Keine Sortierung oder Filter der Routenliste nach Beliebtheit
- Keine Änderung an der globalen Routensuche (`/api/routes`) und am Admin-Bereich

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `gebiete-routen`: neue Anforderungen für Begehungszahlen pro Route, „beliebt“-Markierung im Sektor und „Klassiker“ des Gebiets

## Impact

- Backend: `GET /api/routes/{id}` und `GET /api/sectors/{id}/routes` um `ascentCount`, `lastAscentDate` (und in der Sektorliste `popular`) erweitert; neuer Endpoint `GET /api/areas/{id}/classics`; nur lesend, keine Migration; Tests in `ClimbConnect.Tests`
- Frontend: `route-detail`, `route-badges` (neues „beliebt“-Abzeichen), `area-detail` (Abschnitt „Klassiker“), Typen in `areas.service.ts`
- Bestehende Felder bleiben unverändert – die Erweiterung ist abwärtskompatibel
- Issues: #412 (Backend), #413 (Frontend)
