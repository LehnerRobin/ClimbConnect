# API-Spezifikation

Alle Endpoints des Backends (`backend/ClimbConnect.API/Extensions/*.cs`), Stand Dezember 2026.
Interaktiv ausprobieren: Swagger unter `/swagger` (nur in der Entwicklung).

## Allgemeines

- **Basis-URL:** `https://climbconnect.duckdns.org` (lokal `http://localhost:5004`)
- **Zugriff:** *öffentlich* = ohne Login · *angemeldet* = `Authorization: Bearer <JWT>` · *Admin* = JWT mit Rolle `admin`
- **Termine (#242):** Listen und Detail liefern `isRunning` (läuft vom Start bis Tagesende, Wiener Zeit), `presentCount` (nicht ausgecheckt) und `isCheckedOut`. Standardlisten zeigen laufende und kommende Termine; nach ihrem Tag werden Termine automatisch gelöscht.
- **Grade:** Endpoints mit Graden nehmen `?scale=french|uiaa|american` (Standard `french`); gespeichert wird immer französisch.
- **Paginierung:** `GET /api/areas`, `/api/routes`, `/api/progress/me` mit `?page=&pageSize=` → `{ total, page, pageSize, items }`
- **Statuscodes:** 200/201/204 Erfolg · 400 Validierung (`{ errors }`) · 401 nicht angemeldet · 403 keine Berechtigung · 404 nicht gefunden · 409 Konflikt (z. B. E-Mail/Benutzername vergeben, schon Teilnehmer, Beitrag schon gemeldet) · **429 Too Many Requests** bei Login/Registrierung (mehr als 10 Anfragen pro Minute und IP; Header `Retry-After`)

## Auth

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| POST | `/api/auth/login` | öffentlich · Rate-Limit (429) | Login mit E-Mail + Passwort → JWT |
| POST | `/api/auth/register` | öffentlich · Rate-Limit (429) | Registrieren → JWT |

## Grade & Health

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/grades` | öffentlich | Zentrale Grad-Tabelle (französisch, UIAA, amerikanisch), nach Schwierigkeit sortiert |
| GET | `/api/health` | öffentlich | Health-Check |

## Gebiete

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/areas` | öffentlich | Gebiete mit Suche (`?search=`) und Paginierung, inkl. „heute dort / geplant“ und `nowVisitors` („jetzt dort“: laufende Termine ohne Ausgecheckte, #242) |
| POST | `/api/areas` | Admin | Gebiet anlegen |
| DELETE | `/api/areas/{id}` | Admin | Gebiet samt Sektoren und Routen löschen |
| GET | `/api/areas/{id}` | öffentlich | Ein Gebiet |
| PUT | `/api/areas/{id}` | Admin | Gebiet bearbeiten |
| GET | `/api/areas/{id}/appointments` | öffentlich | Termine eines Gebiets |
| POST | `/api/areas/{id}/appointments` | angemeldet | Termin anlegen |
| GET | `/api/areas/{id}/sectors` | öffentlich | Sektoren eines Gebiets |
| POST | `/api/areas/{id}/sectors` | Admin | Sektor anlegen |

## Sektoren

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| DELETE | `/api/sectors/{id}` | Admin | Sektor samt Routen löschen |
| GET | `/api/sectors/{id}` | öffentlich | Ein Sektor |
| PUT | `/api/sectors/{id}` | Admin | Sektor bearbeiten |
| GET | `/api/sectors/{id}/routes` | öffentlich | Routen eines Sektors (mit hasTopoLine, warningSeverity) |
| POST | `/api/sectors/{id}/routes` | Admin | Route anlegen |

## Routen

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/routes` | öffentlich | Globale Routen-Suche (Name, Grad von–bis, Stil) mit Gebiet, `hasTopoLine`, `warningSeverity`; paginiert |
| GET | `/api/routes/styles` | öffentlich | Alle Stile, die bei Routen vorkommen – für den Stil-Filter (#240) |
| DELETE | `/api/routes/{id}` | Admin | Route löschen |
| GET | `/api/routes/{id}` | öffentlich | Eine Route inkl. Topo-Linie (topoImageId, topoImageUrl, topoLine) |
| PUT | `/api/routes/{id}` | Admin | Route bearbeiten |
| GET | `/api/routes/{id}/community-grade` | öffentlich | Community-Grad: Durchschnitt der subjektiven Gradbewertungen aller User |

## Topos

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| DELETE | `/api/routes/{id}/topo-line` | Admin | Linie einer Route entfernen |
| PUT | `/api/routes/{id}/topo-line` | Admin | Linie einer Route speichern (neu oder überschreiben) |
| GET | `/api/sectors/{id}/topos` | öffentlich | Wandfotos eines Sektors mit eingezeichneten Routen (Nummer, Name, Grad, Community-Grad, Punkte) |
| POST | `/api/sectors/{id}/topos` | Admin | Wandfoto anlegen – das Foto wurde vorher über /api/upload hochgeladen |
| DELETE | `/api/topos/{id}` | Admin | Wandfoto löschen: Die Routen bleiben, verlieren aber ihre Linie; die Bilddatei wird gelöscht (#238) |
| PUT | `/api/topos/{id}` | Admin | Titel und Reihenfolge ändern (das Foto selbst wird nicht getauscht – sonst passen die Linien nicht mehr) |

## Begehungen (Progress)

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| POST | `/api/progress` | angemeldet | Begehung eintragen (Status, Stil, Versuche, Datum, Notiz, subjektiver Grad) |
| GET | `/api/progress/me` | angemeldet | Eigene Begehungen (paginiert) |
| DELETE | `/api/progress/{id}` | angemeldet | Eigene Begehung löschen |
| GET | `/api/progress/{id}` | angemeldet | Eine eigene Begehung |
| PUT | `/api/progress/{id}` | angemeldet | Eigene Begehung ändern |

## Termine

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/appointments` | öffentlich | Alle Termine in einem Zeitraum über ALLE Gebiete – auch vergangene (für den Terminkalender, #298) |
| GET | `/api/appointments/me` | angemeldet | Eigene Termine: selbst erstellte UND beigetretene (für das Profil) |
| GET | `/api/appointments/upcoming` | öffentlich | Nächste Termine über ALLE Gebiete in einer einzigen Anfrage (für die Startseite) |
| DELETE | `/api/appointments/{id}` | angemeldet | Termin löschen – Ersteller oder Admin |
| GET | `/api/appointments/{id}` | öffentlich | Ein Termin mit Teilnehmern und Durchschnittsgrad (in `?scale=`) |
| PUT | `/api/appointments/{id}` | angemeldet | Termin bearbeiten – Ersteller oder Admin |
| DELETE | `/api/appointments/{id}/subscribe` | angemeldet | Termin verlassen |
| POST | `/api/appointments/{id}/subscribe` | angemeldet | Termin beitreten (optional mit Kommentar) |
| POST | `/api/appointments/{id}/checkout` | angemeldet | Auschecken bei einem laufenden Termin – nur Teilnehmer (204; 400 wenn er nicht läuft, 404 wenn nicht dabei), #242 |

## Pinnwand & Melden

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/appointments/{id}/posts` | angemeldet | Beiträge eines Termins, älteste zuerst |
| POST | `/api/appointments/{id}/posts` | angemeldet | Neuer Beitrag – nur Teilnehmer und Ersteller |
| DELETE | `/api/posts/{id}` | angemeldet | Beitrag löschen – Verfasser oder Admin. Auf der Pinnwand ist der Beitrag danach wirklich weg. |

## Safety-Reports

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/areas/{id}/reports` | öffentlich | Freigegebene Warnungen zu Gebiet, Sektoren und Routen; angemeldet zusätzlich die eigenen wartenden |
| POST | `/api/posts/{id}/reports` | angemeldet | Beitrag melden – nur Teilnehmer des Termins, nicht den eigenen Beitrag |
| GET | `/api/reports` | Admin | Alle Reports für die Prüfung im Admin-Bereich, optional nach Status gefiltert. Wartende zuerst, danach die neuesten. |
| POST | `/api/reports` | angemeldet | Safety-Report melden: genau eines von areaId/sectorId/routeId, Text, Schweregrad, Foto → „Pending“ |
| GET | `/api/reports/pending-count` | Admin | `{ count }` der wartenden Reports für den Zähler im Admin-Menü (#320) |
| DELETE | `/api/reports/{id}` | Admin | Report endgültig löschen (z. B. Spam), samt Foto (#238) |
| PUT | `/api/reports/{id}` | Admin | Text, Schweregrad und Zuordnung anpassen (vor oder nach der Freigabe) |
| PUT | `/api/reports/{id}/status` | Admin | Freigeben, ablehnen, als behoben schließen oder zurück auf "wartet" |
| GET | `/api/routes/{id}/reports` | öffentlich | Warnungen bei einer Route: zur Route selbst, zu ihrem Sektor und zum ganzen Gebiet |

## Feedback

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/feedback` | Admin | Admin: alle Einträge, ungelesene zuerst, dann neueste zuerst |
| POST | `/api/feedback` | angemeldet | Feedback schreiben – alle eingeloggten User |
| DELETE | `/api/feedback/{id}` | Admin | Admin: löschen – samt Foto (#238) |
| PUT | `/api/feedback/{id}/read` | Admin | Admin: als gelesen / ungelesen markieren |

## Moderation (Admin)

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/moderation/cases` | Admin | Admin: alle Fälle, neueste Meldung zuerst |
| DELETE | `/api/moderation/cases/{id}` | Admin | Admin: Fall erledigen = Fall, Kopien und Meldungen löschen |
| GET | `/api/moderation/cases/{id}` | Admin | Admin: ein Fall mit dem ganzen Verlauf |

## Favoriten (#181)

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/favorites/areas` | angemeldet | Ids der eigenen Lieblingsgebiete |
| PUT | `/api/favorites/areas/{areaId}` | angemeldet | Gebiet als Favorit merken (idempotent, 204; 404 bei unbekanntem Gebiet) |
| DELETE | `/api/favorites/areas/{areaId}` | angemeldet | Favorit entfernen (204) |

## Benutzer

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/users` | öffentlich | Benutzerliste (öffentlich) |
| DELETE | `/api/users/me` | angemeldet | Eigenes Konto löschen (#232, Recht auf Löschung nach DSGVO). Body: { "password": "..." } |
| GET | `/api/users/me` | angemeldet | Eigenes Profil abrufen |
| PUT | `/api/users/me/password` | angemeldet | Passwort ändern |
| GET | `/api/users/me/sessions` | angemeldet | Eigene vergangene Sessions (Kopien gelöschter Termine), neueste zuerst, Grad in `?scale=` (#242) |
| PUT | `/api/users/me/profile` | angemeldet | Eigenes Profil bearbeiten (Bio und bevorzugte Gradskala) |
| GET | `/api/users/{id}/profile` | öffentlich | Öffentliches Profil: letzte Begehungen |
| GET | `/api/users/{id}/stats` | öffentlich | Begehungen, offene Projekte, Lieblingsgebiet, Besuche pro Gebiet, Grad pro Klettertag (`climbingDays`, #253) |

## Admin

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| GET | `/api/admin/appointments` | Admin | Alle Termine mit Ersteller, ohne Obergrenze (#223) |
| GET | `/api/admin/backup` | Admin | ZIP mit Datenbank und hochgeladenen Bildern (#236) |
| DELETE | `/api/admin/demo-data` | Admin | Löschen – gibt zurück, was entfernt wurde |
| GET | `/api/admin/demo-data` | Admin | Vorschau: was würde gelöscht, was hängt daran (Begehungen, Termine, …)? |
| GET | `/api/admin/users` | Admin | Admin: alle Benutzer mit Rolle (#237) – ohne E-Mail, die braucht man zum Verwalten nicht |
| PUT | `/api/admin/users/{id}/role` | Admin | Admin: Admin-Rechte vergeben oder entziehen (#237). Body: { "role": "admin" |

## Upload

| Methode | Pfad | Zugriff | Beschreibung |
|---|---|---|---|
| POST | `/api/upload` | angemeldet | Bild hochladen (JPEG/PNG/WebP) → URL |
