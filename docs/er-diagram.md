# ER-Diagramm – ClimbConnect (v3)

Datenbank: **SQLite** über EF Core (Code-First, Migrationen in `backend/ClimbConnect.API/Migrations`).
Das Diagramm entspricht den Entity-Klassen in `backend/ClimbConnect.API/Models` (Stand: Dezember 2026).

```mermaid
erDiagram
    USER {
        int Id PK
        string Email
        string Username
        string PasswordHash
        string Role "user | admin"
        string Bio "nullable"
        string PreferredGradeScale "nullable: french | uiaa | american"
        datetime CreatedAtUtc
        bool EmailConfirmed "#243, bestehende Konten true"
        string EmailConfirmationTokenHash "nullable, SHA-256"
        datetime EmailConfirmationExpiresUtc "nullable"
    }
    AREA {
        int Id PK
        string Name
        string Location "nullable"
        string Description "nullable"
        string ImageUrl "nullable"
        double Latitude "nullable"
        double Longitude "nullable"
        string Approach "nullable, #349"
        string Parking "nullable, #349"
        string Orientation "nullable, #349"
        string Rock "nullable, #349"
        string ClosureReason "nullable, Sperre #350"
        date ClosedFrom "nullable"
        date ClosedUntil "nullable"
        datetime CreatedAtUtc
    }
    SECTOR {
        int Id PK
        int AreaId FK
        string Name
        string Description "nullable"
        datetime CreatedAtUtc
    }
    ROUTE {
        int Id PK
        int SectorId FK
        string Name
        string Grade "nullable, franz. Skala"
        int LengthMeters "nullable"
        string Style "nullable"
        string Description "nullable"
        datetime CreatedAtUtc
        int TopoImageId FK "nullable"
        string TopoLine "nullable, JSON-Punkte 0-1"
    }
    FAVORITE_AREA {
        int UserId PK, FK
        int AreaId PK, FK
        datetime CreatedAtUtc
    }
    TOPO_IMAGE {
        int Id PK
        int SectorId FK
        string ImageUrl
        string Title "nullable"
        int SortOrder
        datetime CreatedAtUtc
    }
    PROGRESS {
        int Id PK
        int UserId FK
        int RouteId FK
        string Status "Projekt | Rotpunkt | Flash | Onsight"
        string ClimbingStyle "Toprope | Vorstieg"
        int Attempts
        date Date
        string Notes "nullable"
        string SubjectiveGrade "nullable"
        string SubjectiveGradeComment "nullable"
        datetime CreatedAtUtc
    }
    APPOINTMENT {
        int Id PK
        int AreaId FK
        int CreatedByUserId FK
        string Title
        datetime Date
        string MeetingPoint "nullable"
        string Description "nullable"
        int MinParticipants "nullable"
        int MaxParticipants "nullable"
        datetime CreatedAtUtc
    }
    APPOINTMENT_USER {
        int AppointmentId PK, FK
        int UserId PK, FK
        string Comment "nullable"
        datetime JoinedAtUtc
    }
    FEEDBACK {
        int Id PK
        int UserId FK
        int AreaId FK "nullable"
        int RouteId FK "nullable"
        string Text
        string PhotoUrl "nullable"
        bool IsRead
        datetime CreatedAtUtc
    }
    REPORT {
        int Id PK
        int UserId FK "nullable, null nach Kontolöschung"
        int AreaId FK "nullable"
        int SectorId FK "nullable"
        int RouteId FK "nullable"
        string Text
        string PhotoUrl "nullable"
        string Severity "Low | Medium | High"
        string Status "Pending | Approved | Rejected | Resolved"
        datetime CreatedAtUtc
        datetime ReviewedAtUtc "nullable"
        datetime ResolvedAtUtc "nullable"
        string ResolutionNote "nullable"
    }
    PINNWAND_POST {
        int Id PK
        int AppointmentId FK
        int UserId FK
        string Text
        datetime CreatedAtUtc
    }
    MODERATION_CASE {
        int Id PK
        int AppointmentId "unique, bewusst kein FK"
        string AppointmentTitle "Kopie"
        datetime AppointmentDate "Kopie"
        string AreaName "nullable, Kopie"
        datetime CreatedAtUtc
        datetime LastReportAtUtc
    }
    CASE_POST {
        int Id PK
        int CaseId FK
        int OriginalPostId "kein FK"
        int AuthorId
        string AuthorUsername "Kopie"
        string Text "Kopie"
        datetime CreatedAtUtc
        bool DeletedByAuthor
    }
    POST_REPORT {
        int Id PK
        int CasePostId FK
        int ReporterId
        string ReporterUsername "Kopie"
        string Reason
        string Comment "nullable"
        datetime CreatedAtUtc
    }
    CLIMBING_SESSION {
        int Id PK
        int UserId FK
        int AppointmentId "Kopie, kein FK"
        string Title
        int AreaId "Kopie, kein FK"
        string AreaName
        datetime Date
        string MeetingPoint "nullable"
        string Description "nullable"
        int ParticipantCount
        string ParticipantNames
        string AverageGrade "nullable, franz."
        bool WasCreator
        bool CheckedOut
        datetime ArchivedAtUtc
    }

    AREA ||--o{ SECTOR : "hat"
    SECTOR ||--o{ ROUTE : "hat"
    SECTOR ||--o{ TOPO_IMAGE : "hat Wandfotos"
    TOPO_IMAGE |o--o{ ROUTE : "zeigt Linie von"
    USER ||--o{ FAVORITE_AREA : "merkt sich"
    AREA ||--o{ FAVORITE_AREA : "ist Favorit von"
    AREA ||--o{ APPOINTMENT : "hostet"
    USER ||--o{ APPOINTMENT : "erstellt"
    APPOINTMENT ||--o{ APPOINTMENT_USER : "hat Teilnehmer"
    USER ||--o{ APPOINTMENT_USER : "nimmt teil"
    USER ||--o{ PROGRESS : "erfasst"
    ROUTE ||--o{ PROGRESS : "hat"
    USER ||--o{ FEEDBACK : "schreibt"
    AREA |o--o{ FEEDBACK : "betrifft"
    ROUTE |o--o{ FEEDBACK : "betrifft"
    USER ||--o{ REPORT : "meldet"
    AREA |o--o{ REPORT : "betrifft"
    SECTOR |o--o{ REPORT : "betrifft"
    ROUTE |o--o{ REPORT : "betrifft"
    APPOINTMENT ||--o{ PINNWAND_POST : "hat Pinnwand"
    USER ||--o{ PINNWAND_POST : "schreibt"
    MODERATION_CASE ||--o{ CASE_POST : "enthält Kopien"
    CASE_POST ||--o{ POST_REPORT : "wurde gemeldet"
    USER ||--o{ CLIMBING_SESSION : "hat vergangene"
```

## Erläuterungen

| Punkt | Beschreibung |
|---|---|
| **Hierarchie** | `Area` → `Sector` → `Route`. Eine Route gehört immer zu genau einem Sektor. |
| **Topos (#306)** | Ein Sektor hat beliebig viele Wandfotos (`TopoImage`). Eine Route kann auf einem davon eingezeichnet sein: `TopoImageId` + `TopoLine` (JSON-Liste von Punkten `[x, y]`, relativ zur Bildgröße 0–1, erster Punkt = Einstieg, letzter = Umlenker). Die Nummer im Topo wird nicht gespeichert, sondern von links nach rechts nach dem Einstieg berechnet. Wird ein Wandfoto gelöscht, bleibt die Route und verliert nur ihre Linie; mit dem Sektor verschwinden auch seine Wandfotos. |
| **FavoriteArea (#181)** | Lieblingsgebiete im Konto (n:m User ↔ Area), Schlüssel `(UserId, AreaId)`; verschwindet mit Konto oder Gebiet. |
| **AppointmentUser** | Zwischentabelle (n:m) zwischen `User` und `Appointment`, zusammengesetzter Primärschlüssel `(AppointmentId, UserId)`. |
| **Feedback / Report** | Feedback (#244, ersetzt die früheren öffentlichen Kommentare) geht nur an den Admin und hängt optional an Gebiet **oder** Route. Ein Report hängt an **genau einem** von Gebiet, Sektor oder Route (#224), daher alle drei FKs nullable. |
| **Cascade Delete** | Wird ein Gebiet oder eine Route gelöscht, werden zugehöriges Feedback und Meldungen mitgelöscht. Mit einem Termin verschwinden seine Pinnwand-Beiträge. |
| **Pinnwand (#264)** | `PinnwandPost`: kurze Beiträge von Teilnehmern eines Termins (kein Chat, das Frontend fragt per Polling nach). |
| **Moderation (#264)** | Gemeldete Beiträge landen als **Fall** (`ModerationCase`, einer pro Termin) beim Admin. Fall, Beitrags-Kopien (`CasePost`) und Meldungen (`PostReport`) speichern Titel, Texte und Namen als **Kopie ohne Fremdschlüssel** – so überlebt der Fall das Löschen von Termin, Beitrag oder Konto. Nach 30 Tagen ohne neue Meldung wird ein Fall automatisch gelöscht. |
| **Vergangene Sessions (#242)** | Wird ein Termin nach seinem Tag automatisch gelöscht, bekommt jeder Teilnehmer eine `ClimbingSession` – eine Kopie des letzten Stands (Titel, Gebiet, Teilnehmer, Ø-Grad). Termin und Gebiet stehen absichtlich nur als Wert drin, damit die Kopie auch das Löschen des Gebiets überlebt; sie verschwindet nur mit dem Konto. |
| **Authentifizierung** | Eigene Benutzerverwaltung: Passwort wird gehasht (`PasswordHash`), Login liefert ein JWT. `Role` steuert Admin-Rechte. |
| **Grade** | Wird intern in französischer Skala gespeichert und bei Bedarf über den `GradeConversionService` in UIAA/amerikanisch umgerechnet (`PreferredGradeScale`). |

## Enums

- **Progress.Status:** `Projekt` · `Rotpunkt` · `Flash` · `Onsight`
- **Progress.ClimbingStyle:** `Toprope` · `Vorstieg`
- **Report.Severity:** `Low` · `Medium` · `High`
- **Report.Status:** `Pending` (wartet auf Prüfung) · `Approved` (öffentliche Warnung) · `Rejected` · `Resolved` (behoben)
- **Report.UserId:** wird beim Löschen eines Kontos bei `Approved`/`Resolved` auf null gesetzt, die Warnung bleibt; `Pending`/`Rejected` werden gelöscht (#316)
- **User.Role:** `user` · `admin`
