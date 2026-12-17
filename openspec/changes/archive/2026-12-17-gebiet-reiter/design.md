# Design

## Context

- `area-detail.component.html` ist zweispaltig: links (`cc-col-main`) Explorer + „Sektoren & Routen“ (`id="sektoren"`), rechts (`cc-col-side`) Gebietsinfos, Wetter, Sessions-Kalender mit Pinnwand; darunter Safety-Reports und Feedback. „Navigation starten“ steht im Kopf.
- `area-detail.component.ts` springt nach dem Laden der Sektoren zum URL-Fragment (`#sektoren`), genutzt von `appointment-detail` („area-teaser“-Link).
- Routen werden pro Sektor nachgeladen; Explorer und Kalender laden eigene Daten.

## Goals / Non-Goals

**Goals:**
- Reiter-Zustand allein aus der Adresse ableiten (eine Quelle der Wahrheit)
- Bestehende Komponenten nur verschieben, nicht umbauen

**Non-Goals:**
- Kein Lazy-Loading der Reiter-Inhalte in dieser Änderung (Daten laden wie bisher beim Öffnen der Seite)

## Decisions

**1. Zustand aus `?tab=` per Router, Wechsel per `router.navigate` mit `queryParams`**
Die Komponente liest `tab` aus `route.queryParamMap` (Signal via `toSignal`), unbekannte Werte → `uebersicht`. Ein Reiter-Klick navigiert mit `{ queryParams: { tab }, queryParamsHandling: 'merge' }` – so entsteht ein Verlaufseintrag (Zurück-Taste funktioniert) und Links sind teilbar. Für `uebersicht` wird der Parameter entfernt (saubere Standard-Adresse).
*Alternative:* Zustand nur in einem Signal – Neuladen/Teilen/Zurück gingen verloren (Akzeptanzkriterium). *Alternative:* Unter-Routen `/areas/:id/routen` – mehr Umbau in `app.routes.ts`, Kopfbereich müsste in eine Eltern-Komponente.

**2. Inhalte mit `@switch` statt `hidden`**
Nur der gewählte Reiter wird gerendert. Das hält die Seite am Handy kurz und vermeidet, dass Leaflet-/Explorer-Bausteine unsichtbar initialisiert werden. Daten, die die Seite schon geladen hat (Sektoren, Sessions), bleiben in der Komponente erhalten; Reiterwechsel lädt nichts neu.
*Alternative:* alle Bereiche rendern und per CSS verstecken – einfacher, aber Explorer misst seine Größe im unsichtbaren Zustand falsch.

**3. `#sektoren` weiter unterstützen**
Ist das Fragment `sektoren` gesetzt und kein `tab`, wählt die Komponente `routen` und springt danach wie bisher zum Element.

**4. Reiter-Leiste: WAI-ARIA-Tabs-Muster**
`role="tablist"`, Knöpfe mit `role="tab"`, `aria-selected`, `aria-controls`, Inhaltsbereich `role="tabpanel"`; Pfeil links/rechts, Pos1/Ende wechseln. Am Handy `position: sticky` unter der Kopfnavigation, `overflow-x: auto` mit verstecktem Scrollbalken.

**5. Inhalt je Reiter**
Übersicht: Sperr-Banner, Wetter-Kasten, kompakte Sektorliste (Name + Routenanzahl, Link `?tab=routen`), Feedback-Hinweis. Routen: Explorer, Klassiker, Sektoren mit Routen/Topos/Sonne, Safety-Reports. Sessions: Kalender, kommende Sessions mit Pinnwand, Planen-Knopf. Anreise: Gebietsinfos + „Navigation starten“ (bleibt zusätzlich im Kopf).

## Risks / Trade-offs

- [Viele Konflikte mit #503/#497/#499/#507/#455 in derselben Datei] → diesen Change als letzten umsetzen, `main` direkt vorher ziehen.
- [Inhalte „verschwinden“ für Gewohnte] → Übersicht verlinkt sichtbar auf die anderen Reiter; Vorher/Nachher-Screenshots im PR.
- [Explorer-Größe nach Reiterwechsel] → durch `@switch` neu erzeugt, misst beim Erscheinen korrekt; im Browser prüfen.
