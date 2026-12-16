# Design

## Context

- Der Titel steht heute nur in `frontend/src/index.html`; kein Code setzt ihn. Angular setzt ihn beim Seitenwechsel nur, wenn eine Route `title` hat – sonst bleibt der letzte Titel stehen.
- Alle Seiten sind in `app.routes.ts` definiert (ca. 25 Routen, meist `loadComponent`). Detailseiten laden ihre Daten per Service und speichern sie in einem Feld (`this.area = …`, `this.route = …`, `this.appointment = …`, `this.profile = …`).

## Goals / Non-Goals

**Goals:**
- Das Format „… · ClimbConnect“ steht an genau einer Stelle im Code
- Detailseiten brauchen je nur eine Zeile, um ihren Titel zu setzen

**Non-Goals:**
- Kein Titel-Service mit eigenem Zustand, keine Signals für den Titel

## Decisions

**1. Eigene `TitleStrategy` (`app/title.strategy.ts`)**
Eine Klasse `ClimbConnectTitleStrategy extends TitleStrategy`, registriert in `app.config.ts` mit `{ provide: TitleStrategy, useClass: ClimbConnectTitleStrategy }`. `updateTitle()` nimmt den `title` der Route (z. B. „Sessions“) und setzt „Sessions · ClimbConnect“; ohne `title` den Starttitel. Dazu eine kleine exportierte Funktion `pageTitle(name)`, die genau dieses Format baut.
*Alternative:* in jeder Route den vollen Text „Sessions · ClimbConnect“ eintragen – das Format stünde ~25-mal im Code.

**2. Detailseiten setzen den Titel selbst, nach dem Laden**
In der Route steht ein allgemeiner Titel („Gebiet“, „Route“, „Session“, „Profil“). Im `next`-Handler der Ladefunktion ruft die Komponente `inject(Title).setTitle(pageTitle(name))` auf. Weil die Router-Strategie nur bei Navigation läuft, überschreibt sie diesen Titel nicht nachträglich; bei Wechsel auf ein anderes Gebiet läuft erst die Strategie (allgemeiner Titel), dann wieder der Ladehandler (neuer Name).
*Alternative:* ein Route-Resolver, der die Daten vor dem Seitenaufbau lädt – würde die Seiten verlangsamen und doppelt laden.

**3. Titel je Route (Auszug)**
`areas` „Klettergebiete“, `areas/:id` „Gebiet“, `routes` „Routen“, `routes/:id` „Route“, `appointments` „Sessions“, `appointments/:id` „Session“, Formular-Seiten „Session planen“ / „Session bearbeiten“ / „Begehung eintragen“ / „Begehung bearbeiten“, `climbers` „Kletterer“, `users/:id` „Profil“, `profile` „Mein Profil“, `logbook` „Mein Logbuch“, `admin` „Admin“, `admin/faelle/:id` „Meldung“, `login` „Anmelden“, `register` „Registrieren“, `confirm-email` „E-Mail bestätigen“, `passwort-vergessen` „Passwort vergessen“, `passwort-neu` „Neues Passwort“, `impressum` „Impressum“, `datenschutz` „Datenschutz“, `forbidden` „Kein Zugriff“. `home` bekommt keinen `title` → Starttitel.

## Risks / Trade-offs

- [Neue Route ohne `title` zeigt den Starttitel] → Test, der prüft, dass jede Route außer `home`/Weiterleitungen einen `title` hat.
- [Fehler beim Laden einer Detailseite] → Titel bleibt beim allgemeinen Titel der Route, kein „undefined“ im Tab.
