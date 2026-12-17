# Design

## Context

- Nullwerte entstehen durch Ausdrücke wie `{{ area.todayVisitors ?? 0 }} heute` (Startseite 2×, Gebietsliste), `{{ area.todayAppointments ?? 0 }} Termine heute`, `{{ appointments.length }} Termine` (Gebietskopf), `{{ totalVisitorsToday }} Besucher heute` (Gebietsliste-Kopf) und die Statistik `areaCount / routeCount / userCount` auf der Startseite.
- 16 leere Zustände nutzen bereits die Klasse `cc-state`, aber jeweils mit eigenem Text/Knopf-Mix.
- Ziel der neuen „Session planen“-Knöpfe: heute die Gebietsliste bzw. `areas/:id/appointments/new`; mit #504 zusätzlich `/appointments/new`.

## Goals / Non-Goals

**Goals:**
- Eine Regel („Zähler nur > 0“) statt Einzelfallentscheidungen
- Ein Baustein für leere Zustände

**Non-Goals:**
- Keine Platzhalter-Inhalte, keine Beispieldaten

## Decisions

**1. Null-Ausblenden direkt im Template mit `@if (wert > 0)`**
Kein globaler Pipe-Trick; die Bedingung steht sichtbar am Element. Beim Wert `undefined` gilt dasselbe wie bei 0.
*Alternative:* Pipe `| hideZero` – versteckt die Logik und macht leere Chip-Hüllen schwerer zu vermeiden.

**2. Baustein `app-empty-state`**
`<app-empty-state icon="calendar|mountain|search" text="…" [actionLabel]="…" [actionLink]="…" />`. Nutzt die bestehenden `cc-state`-Styles als Grundlage, damit sich das Aussehen kaum ändert. Knopf ist ein `routerLink`-Link.
*Alternative:* alle 16 Stellen von Hand angleichen – uneinheitlich bei späteren Änderungen.

**3. Knopf-Ziele**
Startbild: zur Gebietsliste (`/areas`), bzw. nach Umsetzung von #504 zu `/appointments/new`. Gebietsseite ohne Sessions: `areas/:id/appointments/new` (vorhanden). Nicht angemeldet: Link zur Anmeldung wie bei #504.

**4. Community-Zahlen**
`stats` zeigt nur Einträge mit Wert > 0; sind alle 0, wird der Abschnitt nicht gerendert.

## Risks / Trade-offs

- [Seite wirkt mit weniger Chips „leerer“] → leere Kästen bekommen dafür eine klare Aktion; Vorher/Nachher-Screenshots im PR.
- [Abhängigkeit zu #504 beim Knopf-Ziel] → funktioniert auch ohne #504 (Ziel `/areas`), Ziel wird nachgezogen.
- [Viele gemeinsame Templates mit #495/#499/#455] → vor der Umsetzung `main` ziehen; kleine Konflikte erwartet.
