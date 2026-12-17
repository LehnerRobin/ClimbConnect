# Design

## Context

- 17 Lade-Texte im Frontend, meist `@if (loading) { <div class="cc-state"><div class="spinner"></div><p>… wird geladen...</p></div> }`.
- Das Logbuch (`user-profile.component`, Ansicht `logbook`) hat für Profil, Statistik und Begehungen keinen eigenen Ladezustand – bis die Daten da sind, sind Bereiche leer und füllen sich nacheinander.
- Farben und Radien kommen aus den globalen Tokens (`--paper-*`, `--radius-*`), Spec `design-system`.

## Goals / Non-Goals

**Goals:**
- Ein Baustein für alle Formen, damit Platzhalter überall gleich aussehen
- Platzhalter grob so groß wie der echte Inhalt (weniger Springen)

**Non-Goals:**
- Kein pixelgenaues Nachbauen jeder Seite

## Decisions

**1. Eine Komponente `app-skeleton` mit Varianten**
`<app-skeleton variant="card|row|text|title" [count]="3" />` rendert `count` Elemente der Variante. Der Lade-Bereich der Seite bekommt `aria-busy="true"` und einen unsichtbaren Text „… wird geladen“ (`.sr-only`); die grauen Flächen selbst sind `aria-hidden`.
*Alternative:* pro Seite eigenes Platzhalter-HTML/CSS – doppelter Code, uneinheitliches Aussehen.

**2. Schimmer per CSS**
Hintergrund `--paper-100` mit einem wandernden, leicht helleren Verlauf (`background-size` + `@keyframes`), 1,4 s. `@media (prefers-reduced-motion: reduce)` schaltet die Animation ab.
*Alternative:* Drehkreisel behalten – zeigt nicht, wie die Seite gleich aussieht.

**3. Größen an die echten Inhalte angelehnt**
Karten-Variante nutzt dieselbe Höhe wie die Gebietskarte (nach #495 ca. 160 px Foto + Text), Zeilen-Variante die Höhe einer Session-Zeile. Bei der Gebietsliste so viele Karten wie in 2 Reihen passen (6).

**4. Logbuch bekommt Lade-Flags**
`user-profile.component.ts` erhält ein Flag für das Laden von Profil/Statistik/Begehungen (das Termin-Flag gibt es schon) und zeigt solange die Platzhalter.

## Risks / Trade-offs

- [Konflikte mit #495/#503/#455 in denselben Templates] → nur den Lade-Zweig ändern; wer später mergt, zieht `main` nach.
- [Schimmer kostet Leistung auf schwachen Handys] → reine CSS-Animation auf `background-position`, kein JavaScript.
