# Design

## Context

- Das Formular `AppointmentFormComponent` hängt an `areas/:id/appointments/new` und `…/:appointmentId/edit`; es liest `areaId` aus dem Pfad und speichert mit `createAppointment(areaId, …)`. Beide Routen sind mit `canActivateAuthRole` geschützt (nicht angemeldet → `/login`).
- Die Sessions-Seite `AppointmentsPageComponent` hält den gewählten Kalendertag in `selectedKey` (Format `yyyy-MM-dd`).
- `shared/area-picker.component.ts` ist eine fertige Gebietsauswahl mit Tipp-Suche (Eingaben `areas`, `selectedId`, Ausgabe `picked`), bisher nur im Admin-Bereich genutzt. `AreasService.getAreas()` liefert alle Gebiete.

## Goals / Non-Goals

**Goals:**
- Dasselbe Formular für beide Wege – keine zweite Formular-Komponente
- Der bestehende Weg über die Gebietsseite verhält sich exakt wie bisher

**Non-Goals:**
- Kein Merken der Herkunftsseite beim Login

## Decisions

**1. Neue Route `appointments/new` auf dieselbe Komponente**
Eintrag in `app.routes.ts` mit `canActivateAuthRole`, **vor** `appointments/:id`, damit „new“ nicht als Session-ID gelesen wird. Das Datum kommt als Query-Parameter `?datum=yyyy-MM-dd`.
*Alternative:* Formular als Dialog auf der Sessions-Seite – mehr Umbau, und Zurück-Taste/Teilen eines Links funktionieren schlechter.

**2. Gebietsfeld nur ohne Gebiet im Pfad**
Die Komponente merkt sich `pickArea = !areaId` beim Start. Nur dann lädt sie `getAreas()` und zeigt `<app-area-picker>` als erstes Feld; `(picked)` setzt `areaId`. `saveAppointment()` meldet bei fehlendem Gebiet „Bitte wähle ein Gebiet.“ (statt bisher „Ungültige Gebiets-ID.“). Zurück-Link: `pickArea` → `/appointments`, sonst wie bisher zum Gebiet.
*Alternative:* eigene `<select>`-Liste – mit über 50 Gebieten unhandlich; der Picker existiert schon.

**3. Datum vorausfüllen**
Beim Anlegen (nicht beim Bearbeiten) liest die Komponente `datum` aus den Query-Parametern. Übernommen wird es nur, wenn es dem Format `yyyy-MM-dd` entspricht und nicht vor heute liegt; sonst bleibt `heute`.

**4. Knopf auf der Sessions-Seite**
Im Kopf der Liste: angemeldet → `<a class="cc-btn" routerLink="/appointments/new" [queryParams]="selectedKey ? { datum: selectedKey } : null">+ Session planen</a>`; nicht angemeldet → `<a routerLink="/login">Anmelden, um eine Session zu planen</a>` (Anmeldestatus aus dem vorhandenen `AuthService`). Der Link im leeren Zustand zeigt auf dasselbe Ziel.

## Risks / Trade-offs

- [Picker ist für den Admin-Bereich gestylt] → passt optisch zu den Formularfeldern (gleiche Höhe, Radius); im Browser am Handy prüfen, ggf. Breite anpassen.
- [Vergangenes Datum aus dem Kalender] → wird verworfen, damit nicht versehentlich eine Session in der Vergangenheit entsteht.
- [Gast landet nach Login auf der Startseite statt im Formular] → bewusst außerhalb des Umfangs, im Proposal vermerkt.
