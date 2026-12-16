# Proposal

## Why

Die Gebietsseite zeigt alles untereinander: Kopf mit Beschreibung, Gebiets-Explorer, Sektoren & Routen (mit Klassikern, Sonnenzeiten, Topos), Gebietsinfos, Wetter, Sessions-Kalender mit Pinnwand, Safety-Reports und Feedback. Am Handy ist die Seite rund **5.300 px** lang (gemessen an „Steinbruch Dörnbach“); am PC bleibt links viel Leerraum, weil die rechte Spalte (Wetter + Kalender) länger ist als die linke. Wer nur die Anreise oder die nächste Session sucht, muss lange wischen (Issue #502).

## What Changes

- Unter dem Kopfbereich eine **Reiter-Leiste** mit vier Bereichen:
  - **Übersicht:** Wetter, Sperren/Warnungen, Sektoren mit Routenanzahl (kompakt, Tipp führt zum Reiter „Routen“), Feedback-Hinweis
  - **Routen:** Gebiets-Explorer, Klassiker, Sektoren mit Routenlisten, Sonnenzeiten und Topos, Safety-Reports
  - **Sessions:** Kalender, kommende Sessions mit Pinnwand, „Session planen“
  - **Anreise:** Gebietsinfos (Zustieg, Parken, Ausrichtung, Fels, Erschließer), „Navigation starten“
- Der gewählte Reiter steht in der Adresse (`?tab=routen`), damit **Neuladen, Teilen und Zurück-Taste** funktionieren. Ohne Angabe öffnet „Übersicht“.
- Der bestehende Link **`/areas/:id#sektoren`** (von der Session-Seite) öffnet den Reiter „Routen“ und springt zu den Sektoren.
- Am Handy ist die Leiste **waagrecht wischbar und bleibt beim Scrollen oben sichtbar**; am PC normale Reiter.
- Barrierefrei als echtes Reiter-Muster (Pfeiltasten, `role="tab"`, `aria-selected`).

**Nicht Teil dieser Änderung:**
- Keine Backend-Änderung, keine neuen Inhalte
- Kopfbereich (Titel, Beschreibung, Favorit, Navigation-Knopf im Kopf) bleibt über den Reitern; „mehr lesen“ ist eigener Change (#503)
- Kein Umbau von Explorer, Kalender, Pinnwand oder Wetter-Kasten selbst

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `gebiete-routen`: neue Anforderung, die Gebietsseite in Reiter mit adressierbarem Zustand zu gliedern

## Impact

- Frontend: `features/areas/area-detail.component.html/.css/.ts` (+ Spec), evtl. kleiner gemeinsamer Baustein `shared/tabs` (nur wenn sinnvoll wiederverwendbar)
- Keine Backend-Änderung, keine neuen Abhängigkeiten
- Größte Überschneidung der Reihe: dieselbe Datei wie #516 („mehr lesen“), #521 (leere Zustände), #520 (Begriff), #519 (Platzhalter) und `design-aufraeumen` (#455). Empfehlung: **nach** diesen umsetzen
- Issue: #502
