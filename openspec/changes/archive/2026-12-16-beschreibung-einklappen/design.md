# Design

## Context

- Die Beschreibung steht in `area-detail.component.html` im Kopfbereich (`app-page-band`) als `<p class="cc-lead">`. Sie wird nach dem Laden des Gebiets angezeigt.
- Messung (siehe proposal.md): 13 Zeilen à ca. 28 px bei 375 px Breite; mit 3 Zeilen wird der Kopfbereich ca. 280 px kürzer.

## Goals / Non-Goals

**Goals:**
- Kürzen rein per CSS, damit es ohne Flackern sofort beim Anzeigen wirkt
- Knopf nur bei tatsächlich abgeschnittenem Text, auch nach Drehen des Handys

**Non-Goals:**
- Kein Kürzen nach Zeichenzahl im Code
- Keine Animation beim Aufklappen

## Decisions

**1. Kürzen mit CSS `line-clamp` statt Zeichen abschneiden**
`@media (max-width: 600px)` setzt auf die Beschreibung `display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden`. Die Klasse `is-expanded` hebt das auf.
*Alternative:* Text im Code nach N Zeichen abschneiden – passt nicht zu unterschiedlichen Bildschirmbreiten und Schriftgrößen.

**2. Abgeschnitten? Messen statt schätzen**
Die Komponente hält ein Signal `descriptionClamped`. Nach dem Anzeigen und bei jeder Größenänderung (`ResizeObserver` auf dem Absatz) vergleicht sie `scrollHeight > clientHeight + 1`. Nur dann wird der Knopf gezeigt. Im aufgeklappten Zustand bleibt der Knopf sichtbar („weniger“). Der Observer wird in `ngOnDestroy` getrennt.
*Alternative:* immer einen Knopf anzeigen – wäre bei kurzen Texten verwirrend (Akzeptanzkriterium des Issues).

**3. Knopf**
`<button type="button" class="cc-link-btn" [attr.aria-expanded]="expanded()" [attr.aria-controls]="…">`; der Absatz bekommt eine `id`. Text „mehr lesen ▾“ / „weniger ▴“, Pfeile mit `aria-hidden`. Am PC (über 600 px) ist der Knopf per CSS ausgeblendet, weil dort nichts gekürzt wird.

## Risks / Trade-offs

- [`ResizeObserver` fehlt in der Test-Umgebung] → Karma läuft in ChromeHeadless, dort ist er vorhanden; im Code trotzdem mit `typeof ResizeObserver !== 'undefined'` absichern.
- [Konflikt mit `design-aufraeumen` in derselben Datei] → nur die Zeile der Beschreibung ändern, Eyebrow nicht anfassen.
