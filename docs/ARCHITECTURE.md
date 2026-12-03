# Architektur – ClimbConnect

## Systemübersicht

ClimbConnect ist eine Web-App für die Klettergemeinschaft in Oberösterreich.
Benutzer können Klettergebiete, Sektoren und Routen einsehen, eigene Begehungen
eintragen, Termine planen (mit Pinnwand), Safety-Warnungen melden und den Admins
Feedback schicken. Routen werden auf Wandfotos (Topos) eingezeichnet.

```
┌──────────────────────────────────────────────────────────────────┐
│                        Browser (Client)                          │
│                   Angular 20 (TypeScript, SPA)                   │
│  ┌────────────┐  ┌────────────┐  ┌──────────────┐  ┌─────────┐ │
│  │  Areas /   │  │  Progress  │  │ Appointments │  │  Admin  │ │
│  │  Routes    │  │  Profile   │  │  Climbers    │  │  Panel  │ │
│  └────────────┘  └────────────┘  └──────────────┘  └─────────┘ │
│           │             JWT-Token (localStorage)                  │
└───────────┼──────────────────────────────────────────────────────┘
            │ HTTP/REST (JSON)
┌───────────▼──────────────────────────────────────────────────────┐
│                    .NET 8 Minimal API (Backend)                   │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  AuthEndpoints  AreaEndpoints  RouteEndpoints  ...           │ │
│  │  ProgressEndpoints  AppointmentEndpoints  PinnwandEndpoints  │ │
│  │  ReportEndpoints  FeedbackEndpoints  ModerationEndpoints     │ │
│  │  TopoEndpoints  UserEndpoints  UploadEndpoints  Backup ...   │ │
│  └──────────────────────────────────────────────────────────────┘ │
│  ┌──────────────────┐  ┌────────────────────────────────────────┐ │
│  │  AppDbContext    │  │  GradeConversionService                │ │
│  │  (EF Core 8)     │  │  (Franz. → UIAA → Amerikanisch)       │ │
│  └──────────────────┘  └────────────────────────────────────────┘ │
└───────────┬──────────────────────────────────────────────────────┘
            │ EF Core (SQLite)
┌───────────▼──────────────────────────────────────────────────────┐
│                       SQLite-Datenbank                            │
│  Users  Areas  Sectors  Routes  Progresses  Appointments         │
│  AppointmentUsers  Feedback  Reports  PinnwandPosts  TopoImages  │
│  ModerationCases  CasePosts  PostReports  FavoriteAreas          │
│  ClimbingSessions                                                │
└──────────────────────────────────────────────────────────────────┘
```

## Stack

| Schicht      | Technologie                                 |
|-------------|---------------------------------------------|
| Frontend    | Angular 20, TypeScript, Standalone Components |
| Backend     | .NET 8 Minimal API, C#                      |
| ORM         | Entity Framework Core 8                     |
| Datenbank   | SQLite (Entwicklung & Produktion)           |
| Auth        | JWT (eigenes System, HS256)                 |
| Tests       | xUnit, Microsoft.AspNetCore.Mvc.Testing, EF InMemory |
| CI/CD       | GitHub Actions                              |
| Hosting     | Oracle Cloud Always Free (ARM-VM), Docker Compose, Caddy (HTTPS) – siehe `DEPLOYMENT.md` |

## Backend-Struktur

```
backend/ClimbConnect.API/
├── Data/
│   └── AppDbContext.cs          – EF Core DbContext, 16 DbSets
├── Dtos/                        – Request-Payloads (Records mit DataAnnotations)
├── Extensions/                  – Endpoint-Klassen (je eine Datei pro Ressource)
│   ├── AuthEndpoints.cs         – POST /register, POST /login
│   ├── AreaEndpoints.cs         – CRUD /api/areas (Admin: schreiben)
│   ├── SectorEndpoints.cs       – CRUD /api/sectors
│   ├── RouteEndpoints.cs        – CRUD /api/routes, Community-Grad
│   ├── ProgressEndpoints.cs     – CRUD /api/progress (User: eigene)
│   ├── AppointmentEndpoints.cs  – CRUD /api/appointments, subscribe/unsubscribe
│   ├── PinnwandEndpoints.cs     – Beiträge zu Terminen, Beitrag melden
│   ├── ModerationEndpoints.cs   – Admin: gemeldete Beiträge als Fälle
│   ├── FeedbackEndpoints.cs     – Feedback an die Admins (ersetzt Kommentare)
│   ├── FavoriteEndpoints.cs     – Lieblingsgebiete im Konto
│   ├── ReportEndpoints.cs       – Safety Reports (User meldet, Admin prüft und gibt frei)
│   ├── TopoEndpoints.cs         – Wandfotos und Routenlinien
│   ├── GradeEndpoints.cs        – GET /api/grades (zentrale Grad-Tabelle)
│   ├── UserEndpoints.cs         – Profil, Statistiken, Passwort, öffentliche Profile, Konto löschen
│   ├── UploadEndpoints.cs       – POST /api/upload (Bild-Upload)
│   ├── BackupEndpoints.cs       – Admin: Datenbank-Backup herunterladen
│   ├── DemoDataEndpoints.cs     – Admin: Demo-Daten anzeigen/entfernen
│   └── RateLimitPolicies.cs     – Rate-Limit für Login/Registrierung
├── Migrations/                  – EF Core Migrationen
├── Models/                      – Entitäts-Klassen
├── Services/
│   ├── GradeConversionService.cs – Grad-Konversion: Französisch ↔ UIAA ↔ Amerikanisch
│   ├── JwtService.cs            – Token erzeugen
│   ├── ModerationCleanupService.cs – löscht alte Moderationsfälle (Hintergrunddienst)
│   ├── AppointmentArchiveService.cs – vergangene Termine → Sessions, dann löschen (alle 15 min)
│   ├── UploadStorage.cs         – Bilddateien speichern/löschen
│   └── DemoDataService.cs, TopoLine.cs, AppTime.cs, CurrentRoleCheck.cs
└── Program.cs                   – App-Konfiguration, Middleware, JWT, Swagger
```

## Frontend-Struktur

```
frontend/src/
├── app/
│   ├── admin/                   – Admin-Panel (Gebiete/Sektoren/Routen, Reports, Feedback,
│   │                              Moderation, Termine, Topos, Benutzer)
│   ├── features/
│   │   ├── areas/               – Gebietsliste + Area-Detailseite
│   │   ├── appointments/        – Termin-Formular
│   │   ├── climbers/            – Benutzer suchen
│   │   ├── auth/                – Login + Registrierung
│   │   ├── home/                – Startseite
│   │   ├── legal/               – Impressum, Datenschutz
│   │   ├── pinnwand/            – Pinnwand eines Termins
│   │   ├── progress/            – Begehung eintragen/bearbeiten
│   │   ├── routes/              – Route-Detailseite
│   │   └── users/               – Öffentliches Profil
│   ├── guards/
│   │   └── auth-role.guard.ts   – Routen-Guard (eingeloggt, Admin)
│   ├── interceptors/
│   │   ├── jwt.interceptor.ts   – Fügt Bearer-Token zu jedem Request hinzu
│   │   └── error.interceptor.ts – 401 → /login, 403 → /forbidden
│   ├── menu/                    – Navigationsleiste
│   ├── shared/                  – wiederverwendbare Komponenten (Topo-Viewer, Lightbox, Safety-Reports …)
│   └── user-profile/            – Eigenes Profil, Statistiken (Grad pro Klettertag), Passwort
├── services/
│   ├── areas.service.ts         – HTTP-Calls für Areas, Routes, Progress, Termine, Reports
│   ├── grade.service.ts         – Grad-Tabelle (einmal geladen)
│   ├── feedback / pinnwand / moderation / topo .service.ts
│   ├── auth.service.ts          – Login/Logout, JWT-Parsing, Rollenverwaltung
│   ├── admin.service.ts         – Admin-spezifische HTTP-Calls
│   ├── favorites.service.ts     – Lieblingsgebiete über die API (#181)
│   └── user.service.ts          – Profil, Statistiken, Passwort
└── environments/                – API-URL pro Umgebung
```

## Rollen

| Rolle   | Kann                                                               |
|---------|--------------------------------------------------------------------|
| `admin` | Gebiete/Sektoren/Routen/Topos verwalten; Reports prüfen; Feedback lesen; Moderationsfälle; Rollen vergeben; Backup |
| `user`  | Lesen, Fortschritt eintragen, Termine erstellen/beitreten, Pinnwand, Safety-Reports, Feedback |

Rollen werden beim Login als JWT-Claim (`role`) gesetzt und vom Backend bei jedem
Request über `.RequireAuthorization("Admin")` / `.RequireAuthorization("User")` geprüft.

## Authentifizierung

```
Browser                          Backend
  │                                │
  │  POST /api/auth/login           │
  │  { email, password }  ────────► │
  │                                 │  BCrypt.Verify → JWT erzeugen
  │  { token: "eyJ..." }  ◄──────── │
  │                                 │
  │  GET /api/areas                 │
  │  Authorization: Bearer eyJ... ► │
  │                                 │  JWT validieren → userId aus Claim
  │  { total, page, items: [...] }  │
  │  ◄────────────────────────────  │
```

## Grad-Konversion

Routen werden intern in der **französischen Skala** gespeichert (z. B. `6a`, `7b+`).
Beim Abrufen wird über `?scale=french|uiaa|american` die gewünschte Ausgabeskala übergeben.

`GradeConversionService` enthält eine geordnete Liste aller Französischen Grade und
Mappings zu UIAA und Amerikanisch. Der Community-Grad berechnet sich aus dem
Durchschnitt aller subjektiven Gradbewertungen der Benutzer.

## Paginierung

Listen-Endpoints (`GET /api/areas`, `GET /api/routes`, `GET /api/progress/me`)
unterstützen `?page=1&pageSize=20` und geben zurück:

```json
{
  "total": 42,
  "page": 1,
  "pageSize": 20,
  "items": [...]
}
```

## Integrationstests

Das Projekt `backend/ClimbConnect.Tests` enthält xUnit-Tests mit einer
In-Memory-SQLite-Datenbank pro Testklasse. Testabdeckung:
- `AuthTests` – Register, Login, Validierung
- `AreaTests` – CRUD, Authentifizierung, Paginierung
- `ProgressTests` – Begehungen, Eigentümerschutz

## Architekturentscheidungen

| Entscheidung | Statt | Begründung |
|---|---|---|
| **Eigenes JWT-Login** (BCrypt + HS256, Rollen `user`/`admin`) | Keycloak | Nur zwei Rollen nötig; ein zusätzlicher Identity-Server wäre auf einem kleinen Gratis-Server zu schwer und für die Diplomarbeit schwer zu erklären. Login und Registrierung sind per Rate-Limit geschützt (10 Anfragen/Minute/IP, sonst **429**). |
| **SQLite** | PostgreSQL | Eine Datei, kein eigener Datenbank-Server; reicht für die erwartete Nutzerzahl. Backup = Datei kopieren (`deploy/oracle/backup.sh`, Admin-Download `/api/admin/backup`). |
| **Oracle Cloud Always Free** (Docker Compose + Caddy) | Railway | Railway wurde zu teuer. Oracle bietet dauerhaft gratis eine ARM-VM; Caddy holt automatisch das HTTPS-Zertifikat. |
| **Geprüfte Safety-Reports** | öffentliche Kommentare | Warnungen zu Haken/Steinschlag sind sicherheitsrelevant: ein Admin gibt sie frei, bevor alle sie sehen. Allgemeine Rückmeldungen gehen als **Feedback** nur an die Admins (#244) – so gibt es keine öffentlichen Inhalte, die man moderieren muss. |
| **Pinnwand mit Polling** (alle 15 s) | WebSockets/SignalR | Kurze Absprachen zu einem Termin, kein Chat. Polling braucht keine dauerhafte Verbindung und funktioniert hinter jedem Proxy. |
| **Termine löschen, Sessions als Kopie** (#242) | Termine dauerhaft aufheben | Termine gelten nur für ihren Tag. Danach verschwinden sie aus allen öffentlichen Listen; jeder Teilnehmer behält eine private Kopie im Profil. So bleiben Listen und Kalender schlank und fremde Teilnahmen nicht dauerhaft öffentlich. |
| **Moderationsfälle als Kopie** | Fremdschlüssel auf Beitrag/Termin | Ein gemeldeter Beitrag soll für den Admin sichtbar bleiben, auch wenn Verfasser oder Termin ihn löschen. Nach 30 Tagen ohne neue Meldung wird der Fall automatisch entfernt (Datenschutz). |
| **Grade intern französisch** | in jeder Skala speichern | Eine zentrale Tabelle (`GradeConversionService`, `GET /api/grades`); Durchschnitt und Vergleich laufen über den Rang in dieser Tabelle. |

