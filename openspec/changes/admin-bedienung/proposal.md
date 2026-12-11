## Why

Beim Durchtesten des Admin-Bereichs am 11.12.2026 (PC und Handy-Breite) sind viele Hürden aufgefallen. Live gibt es 53 Gebiete und 69 Sektoren. Das Einpflegen von Routen, Topos, Ausrichtungen und Erschließern steht erst bevor.

Die gefundenen Hürden:
- Meldungen erscheinen außerhalb des Blickfelds.
- Gebiete sind schwer zu finden, und man sieht nicht, wo Infos fehlen.
- Gebiet und Sektor müssen in jedem Reiter neu gewählt werden.
- Das Gebietsformular ist sehr lang.
- Eine gefährliche Aktion steht ganz oben.

Ziel: Wir Admins sollen die Daten **schnell, sicher und ohne Umwege** pflegen können.

Issue: #456 (Sammel-Story) mit den Stories #462–#469. OpenSpec-Task: #457. Der Bug #461 wird ohne OpenSpec behoben.

## What Changes

**Priorität Hoch**
- **#462 Rückmeldung beim Speichern:** Erfolg und Fehler erscheinen als Toast. Fehler stehen zusätzlich direkt über den Speichern-Knöpfen. Während des Speicherns zeigt der Knopf „Speichere …“ und ist gesperrt. Ein geöffnetes Formular wird sichtbar gescrollt und das erste Feld fokussiert.
- **#463 Gebietsliste:**
  - Suchfeld nach Name und Ort, Filter „nur unvollständige“.
  - Kompakte Zeilen mit „3 Sektoren · 24 Routen“ und Hinweis-Chips, was fehlt: Standort, Sektoren, Zustieg, Erschließer, Bild.
  - Die Knöpfe sind ohne Seitwärts-Scrollen erreichbar.
  - Neuer Endpunkt `GET /api/admin/areas/overview` (nur Admin).
- **#464 Auswahl merken:** Gebiet und Sektor gelten für alle Reiter und stehen in der Adresse (`?tab=routes&area=3&sector=5`). Dazu kommen Sprünge „Sektoren →“, „Routen →“, „Topo →“ und eine Gebietsauswahl mit Tipp-Suche.
- **#465 Bearbeiten von der Gebietsseite:** Für Admins gibt es einen Knopf „Bearbeiten“ im Kopf und einen Link „Sektor bearbeiten“. Beide öffnen das Formular direkt (`?edit=<id>`).

**Priorität Mittel**
- **#466 Admin-Kopf und Reiter:**
  - Schmaler Kopf ohne großes Foto.
  - Reiter in Gruppen: Inhalte · Community · Benutzer. Am Handy kann man sie waagrecht wischen.
  - Zähler auch bei Feedback (ungelesen) und Pinnwand (offene Fälle).
  - „Backup“ und „Beispieldaten entfernen“ wandern in den Bereich „Werkzeuge“ ganz unten.
- **#467 Gebietsformular:**
  - Abschnitte: Grunddaten · Lage · Fels & Infos · Sperre.
  - Ein Feld „Koordinaten einfügen“ nimmt „47.8634, 13.8392“ aus Google Maps. Liegt der Punkt nicht in Österreich, erscheint ein Hinweis.
  - Speichern und Abbrechen bleiben unten am Bildschirmrand sichtbar.
- **#468 Gebietsbild hochladen:** Das Foto lässt sich über den vorhandenen `POST /api/upload` hochladen, mit Vorschau. Das URL-Feld bleibt als Alternative.
- **#469 Benutzer:** Die Liste zeigt „nicht bestätigt“ und hat einen passenden Filter. Neu ist der Admin-Endpunkt `POST /api/admin/users/{id}/resend-confirmation` mit dem Knopf „Bestätigungsmail erneut senden“.

**Nicht Teil der Änderung:**
- Keine neuen Admin-Rechte oder Rollen.
- Keine E-Mail-Adressen in der Benutzerliste (Datenschutz wie bisher).
- Kein Bild-Zuschnitt und keine Mehrfach-Fotos pro Gebiet.
- Keine Änderung an Topo-Editor, Reports, Pinnwand-Fällen und Feedback, abgesehen von den Zählern.
- Das Admin-Dashboard mit Kennzahlen ist eine eigene Story (#327).

## Capabilities

### New Capabilities
- `admin-bereich`: Bedienung des Admin-Bereichs (Rückmeldungen, Navigation, Gebietsübersicht, Formulare, Benutzerhilfe).

### Modified Capabilities
(keine)

## Impact

- **Backend:**
  - `GET /api/admin/areas/overview` und `POST /api/admin/users/{id}/resend-confirmation`.
  - Die Admin-Benutzerliste liefert zusätzlich `emailConfirmed`.
  - Tests.
- **Frontend:**
  - `admin.component.*`: Kopf, Reiter, Gebietsliste, Formulare, Auswahl über die Adresse.
  - Gebietsseite: Bearbeiten-Knopf.
  - Admin-Benutzer-Komponente.
  - Tests.
- Jede Story kommt als eigener PR, in der Reihenfolge der Priorität.
