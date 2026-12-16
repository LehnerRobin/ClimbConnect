# UML-Diagramme – ClimbConnect

Stand: Dezember 2026. Diese Datei enthält:

1. [Use-Case-Diagramm](#1-use-case-diagramm) – wer kann was im System?
2. [Klassendiagramm](#2-klassendiagramm-domain-model) – Entity-Klassen aus `backend/ClimbConnect.API/Models` und ihre Beziehungen
3. [Klassendiagramm Backend-Struktur](#3-klassendiagramm-backend-struktur) – Endpoints, Services, Hintergrunddienste
4. [Sequenzdiagramm](#4-sequenzdiagramm-einer-session-beitreten) – Ablauf „Einer Session beitreten“

Alle Diagramme sind in Mermaid geschrieben und werden direkt auf GitHub gerendert.
Die Attribute jeder Tabelle stehen im [ER-Diagramm](er-diagram.md), alle Endpunkte in der
[API-Spezifikation](API_SPEC.md).

---

## 1. Use-Case-Diagramm

Akteure:
- **Besucher:in**: nicht eingeloggt
- **User**: eingeloggt, erbt alle Rechte des Besuchers
- **Admin**: erbt alle Rechte des Users

```mermaid
flowchart LR
    Besucher(["👤 Besucher:in"])
    User(["👤 User"])
    Admin(["👤 Admin"])

    User -. erbt .-> Besucher
    Admin -. erbt .-> User

    subgraph ClimbConnect
        direction TB
        UC1(("Registrieren, E-Mail bestätigen,<br/>Einloggen, Passwort vergessen"))
        UC2(("Gebiete, Sektoren, Routen<br/>& Topos ansehen"))
        UC3(("Karte mit Wetter,<br/>Sonne/Schatten ansehen"))
        UC4(("Öffentliches Profil ansehen"))

        UC5(("Begehung eintragen<br/>(Status, Art, Versuche, Grad)"))
        UC6(("Logbuch & Statistik ansehen"))
        UC7(("Session planen"))
        UC8(("Session beitreten / austreten,<br/>Pinnwand, Beitrag melden"))
        UC9(("Feedback ans Team senden"))
        UC10(("Safety-Report erstellen"))
        UC11(("Favoriten, Profil, Passwort,<br/>Konto löschen"))

        UC12(("Gebiete, Sektoren, Routen<br/>& Topos verwalten"))
        UC13(("Safety-Reports prüfen<br/>und freigeben"))
        UC14(("Feedback, gemeldete Beiträge,<br/>Sessions & Benutzer verwalten"))
        UC15(("Kennzahlen & Backup"))
    end

    Besucher --> UC1
    Besucher --> UC2
    Besucher --> UC3
    Besucher --> UC4

    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9
    User --> UC10
    User --> UC11

    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
```

| Use Case | Akteur | API-Endpunkt(e) |
|---|---|---|
| Registrieren / Einloggen | Besucher:in | `POST /api/auth/register`, `/confirm-email`, `/login`, `/forgot-password`, `/reset-password` |
| Gebiete, Sektoren, Routen & Topos ansehen | Besucher:in | `GET /api/areas`, `GET /api/areas/{id}/sectors`, `GET /api/sectors/{id}/routes`, `GET /api/sectors/{id}/topos`, `GET /api/routes/{id}` |
| Karte, Wetter, Sonne/Schatten | Besucher:in | `GET /api/areas/weather`, `GET /api/areas/{id}/weather`, `GET /api/sectors/{id}/sun` |
| Öffentliches Profil ansehen | Besucher:in | `GET /api/users/{id}/profile`, `GET /api/users/{id}/stats` |
| Begehung eintragen | User | `POST/PUT/DELETE /api/progress`, `GET /api/progress/me` |
| Session planen | User | `POST /api/areas/{id}/appointments` |
| Session beitreten / austreten, Pinnwand | User | `POST/DELETE /api/appointments/{id}/subscribe`, `GET/POST /api/appointments/{id}/posts`, `POST /api/posts/{id}/reports` |
| Feedback senden | User | `POST /api/feedback` (optional mit Foto über `POST /api/upload`) |
| Safety-Report erstellen | User | `POST /api/reports` |
| Favoriten, Profil, Konto | User | `PUT/DELETE /api/favorites/areas/{id}`, `PUT /api/users/me/profile`, `PUT /api/users/me/password`, `DELETE /api/users/me` |
| Gebiete/Sektoren/Routen/Topos verwalten | Admin | `POST/PUT/DELETE` auf `/api/areas`, `/api/sectors`, `/api/routes`, `/api/topos` |
| Safety-Reports prüfen | Admin | `GET /api/reports`, `PUT /api/reports/{id}`, `PUT /api/reports/{id}/status` |
| Feedback, Moderation, Sessions, Benutzer | Admin | `GET /api/feedback`, `GET /api/moderation/cases`, `GET /api/admin/appointments`, `GET /api/admin/users`, `PUT /api/admin/users/{id}/role` |
| Kennzahlen & Backup | Admin | `GET /api/admin/stats`, `GET /api/admin/backup` |

---

## 2. Klassendiagramm (Domain Model)

Nur Klassen und Beziehungen – die Attribute stehen im [ER-Diagramm](er-diagram.md).

```mermaid
classDiagram
    direction LR

    class User
    class Area
    class Sector
    class Route
    class TopoImage
    class Progress
    class FavoriteArea
    class Appointment
    class AppointmentUser
    class PinnwandPost
    class ClimbingSession
    class Feedback
    class Report
    class ModerationCase
    class CasePost
    class PostReport
    class ProgressConst {
        <<static>>
        +string[] Statuses$
        +string[] Styles$
    }

    Area "1" *-- "0..*" Sector : Sectors
    Sector "1" *-- "0..*" Route : Routes
    Sector "1" *-- "0..*" TopoImage : Wandfotos
    TopoImage "0..1" -- "0..*" Route : Linie eingezeichnet

    User "1" -- "0..*" Progress : Begehungen
    Route "1" -- "0..*" Progress : Begehungen
    User "1" -- "0..*" FavoriteArea
    Area "1" -- "0..*" FavoriteArea

    Area "1" -- "0..*" Appointment : Sessions
    User "1" -- "0..*" Appointment : erstellt
    Appointment "1" *-- "0..*" AppointmentUser : Teilnehmer
    User "1" -- "0..*" AppointmentUser
    Appointment "1" *-- "0..*" PinnwandPost : Pinnwand
    User "1" -- "0..*" PinnwandPost
    User "1" *-- "0..*" ClimbingSession : vergangene Sessions

    User "1" -- "0..*" Feedback
    Area "0..1" -- "0..*" Feedback
    Route "0..1" -- "0..*" Feedback
    User "0..1" -- "0..*" Report : meldet
    Area "0..1" -- "0..*" Report
    Sector "0..1" -- "0..*" Report
    Route "0..1" -- "0..*" Report

    ModerationCase "1" *-- "0..*" CasePost : Kopien
    CasePost "1" *-- "0..*" PostReport : Meldungen

    ProgressConst <.. Progress : Status/ClimbingStyle validiert
```

**Hinweise**
- Komposition (◆): Wird das Ganze gelöscht, verschwinden die Teile mit – z. B. Sektoren mit dem
  Gebiet, Pinnwand-Beiträge mit der Session.
- `Feedback` hängt optional an Gebiet **oder** Route, ein `Report` an genau einem von Gebiet,
  Sektor oder Route.
- `ClimbingSession`, `ModerationCase`, `CasePost` und `PostReport` speichern Namen und Texte als
  **Kopie ohne Fremdschlüssel** zur Session bzw. zum Beitrag – sie überleben deren Löschen.

---

## 3. Klassendiagramm Backend-Struktur

Aufbau der .NET 8 Minimal API: Jede Endpoint-Gruppe ist eine statische Extension-Klasse
(`backend/ClimbConnect.API/Extensions`), die in `Program.cs` registriert wird. Fachlogik, die
mehrere Gruppen brauchen, liegt in `Services/`.

```mermaid
classDiagram
    direction TB

    class Program {
        <<entry point>>
    }
    class AppDbContext {
        <<EF Core, SQLite>>
    }
    class SeedData {
        <<static>>
    }
    class ValidationFilter {
        <<IEndpointFilter>>
    }

    class Endpoints {
        <<18 Gruppen>>
        Auth · User · Area · Sector · Route · Topo
        Progress · Appointment · Pinnwand · Moderation
        Report · Feedback · Favorite · Grade · Upload
        Stats · Backup · DemoData
    }

    class JwtService
    class GradeConversionService {
        <<static>>
    }
    class WeatherService
    class SunExposure {
        <<static>>
    }
    class UploadStorage
    class EmailSender
    class AscentStats {
        <<static>>
    }

    class AppointmentArchiveService {
        <<BackgroundService>>
        vergangene Sessions archivieren
    }
    class ModerationCleanupService {
        <<BackgroundService>>
        Fälle nach 30 Tagen löschen
    }
    class MailHealthService

    Program --> Endpoints : registriert
    Program --> SeedData : beim Start
    Program --> ValidationFilter : für alle Endpoints
    Program --> AppointmentArchiveService
    Program --> ModerationCleanupService

    Endpoints ..> AppDbContext
    Endpoints ..> JwtService : Token (Auth)
    Endpoints ..> GradeConversionService : Skala umrechnen
    Endpoints ..> WeatherService : Open-Meteo, Cache
    Endpoints ..> SunExposure : Sonnenzeiten
    Endpoints ..> UploadStorage : Bilder
    Endpoints ..> EmailSender : Bestätigung, Passwort
    Endpoints ..> AscentStats : Klassiker, „beliebt“
    MailHealthService ..> EmailSender
    AppointmentArchiveService ..> AppDbContext
    ModerationCleanupService ..> AppDbContext
```

---

## 4. Sequenzdiagramm: Einer Session beitreten

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Angular Frontend
    participant INT as jwtInterceptor
    participant API as AppointmentEndpoints
    participant DB as AppDbContext / SQLite

    U->>FE: Klick auf "Beitreten"
    FE->>INT: POST /api/appointments/{id}/subscribe
    INT->>API: Request + Bearer-Token im Authorization-Header
    API->>API: Policy "User" prüfen (JWT gültig, Rolle aus der Datenbank)
    alt Token ungültig / fehlt
        API-->>FE: 401 Unauthorized
        FE-->>U: Weiterleitung zum Login
    else Token gültig
        API->>DB: Session inkl. Teilnehmer laden
        alt Session nicht gefunden
            API-->>FE: 404 Not Found
        else bereits Teilnehmer
            API-->>FE: 409 Conflict
            FE-->>U: Fehlermeldung anzeigen
        else MaxParticipants erreicht
            API-->>FE: 400 Bad Request (voll)
            FE-->>U: Fehlermeldung anzeigen
        else OK
            API->>DB: AppointmentUser speichern
            DB-->>API: gespeichert
            API-->>FE: 200 OK
            FE-->>U: Teilnehmerliste aktualisiert, Pinnwand sichtbar
        end
    end
```
