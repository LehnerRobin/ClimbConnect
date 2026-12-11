# Proposal

## Why

Wir sehen derzeit nicht, wie ClimbConnect genutzt wird: Wie viele Leute sind registriert, wie viel wird geloggt, welche Gebiete sind beliebt, wo wartet Arbeit auf uns Admins? Für Entscheidungen im Team und für die Diplomarbeits-Präsentation brauchen wir diese Zahlen auf einen Blick (Issue #327).

## What Changes

- Neuer Endpoint `GET /api/admin/stats` (nur Admin) mit zusammengefassten Kennzahlen:
  - Benutzer gesamt und neu pro Monat (letzte 12 Monate)
  - Begehungen gesamt und pro Monat (letzte 12 Monate)
  - Sessions und Teilnahmen pro Monat (laufende und vergangene Sessions)
  - Top 5 Routen und Top 5 Gebiete nach Anzahl Begehungen
  - Offene Arbeit: wartende Safety-Reports, offene Moderationsfälle, ungelesenes Feedback
  - Topo-Fortschritt: Routen mit eingezeichneter Linie im Verhältnis zu allen Routen, Wandfotos gesamt
- Neuer erster Admin-Reiter **„Übersicht“** mit Kennzahl-Kacheln, Balkendiagrammen pro Monat und den Top-Listen; Kacheln für offene Arbeit führen direkt zum passenden Reiter.
- Nur Summen und Zählungen – keine Namen, E-Mails oder einzelnen Begehungen von Personen.

**Nicht Teil dieser Änderung:**
- Keine öffentliche Statistikseite für normale User
- Kein Export (CSV/PDF) und keine frei wählbaren Zeiträume – fest die letzten 12 Monate
- Keine Besucher- oder Seitenaufruf-Statistik (kein Tracking)
- Keine Änderung an den bestehenden Admin-Reitern außer der Reihenfolge (Übersicht kommt zuerst)

## Capabilities

### New Capabilities
- `admin-kennzahlen`: zusammengefasste Nutzungszahlen der App für Admins (Endpoint und Übersicht-Reiter), ohne personenbezogene Daten

### Modified Capabilities
<!-- keine -->

## Impact

- Backend: neue Endpoint-Datei für Admin-Statistiken, Tests in `ClimbConnect.Tests`; liest nur, keine Migration
- Frontend: neuer Admin-Reiter „Übersicht“ (eigene Komponente, Chart.js ist bereits Abhängigkeit), `admin.service.ts` erweitert; Standard-Reiter beim Öffnen von `/admin` wird „Übersicht“
- Issues: #415 (Backend), #416 (Frontend)
