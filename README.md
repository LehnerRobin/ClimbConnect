# ClimbConnect

Webanwendung zur Erfassung und Analyse von Kletterfortschritten in den Seilklettergebieten Oberösterreichs.

Diplomarbeit / Projekt an der HTL Leonding · Team: **Robin Lehner** (Backend & Datenbank), **Mohamed Attia** (Frontend), **Hamid Faru** (Frontend)

**🌐 Live: https://climbconnect.duckdns.org**

---

## 🚀 Überblick

Mit **ClimbConnect** können Kletterer:innen:

- Klettergebiete, Sektoren und Routen in OÖ ansehen – mit Karte, Wetter, Sonne/Schatten pro Sektor, Topos (Wandfotos mit eingezeichneten Routen), Suche und Favoriten
- in der Gebietsliste sehen, wie viele Leute heute dort sind und wie viele noch kommen
- ihren Fortschritt pro Route dokumentieren (Status, Begehungsart, Versuche, subjektiver Grad)
- Statistiken über ihre Entwicklung ansehen (Grad-Entwicklung, Grad-Pyramide, offene Projekte, Lieblingsgebiet)
- Sessions pro Gebiet planen, beitreten und austreten („gemeinsam klettern“), mit Kalender, Pinnwand und Ø-Grad der Gruppe
- öffentliche Profile mit den letzten Begehungen anderer ansehen
- Safety-Reports erfassen (vom Team geprüft, bevor sie als Warnung erscheinen) und Feedback ans Team senden

Admins pflegen Gebiete, Sektoren, Routen und Topos in einem eigenen Admin-Bereich (auch am Handy) mit Kennzahlen-Übersicht. Aus den subjektiven Gradbewertungen der User entsteht ein **Community-Grad**.

Grade werden intern in französischer Skala gespeichert und je nach Benutzereinstellung in **Französisch, UIAA oder Amerikanisch** angezeigt.

Das Projekt wird im **Scrum-Prozess** umgesetzt (User Stories mit Tasks als Sub-Issues, Story Points, Sprints im [Project Board](https://github.com/users/LehnerRobin/projects/4)). Neue Funktionen werden zuerst mit **[OpenSpec](openspec/)** geplant und vom Team freigegeben.

---

## 📍 Stand

Die Meilensteine aus [meilensteine.md](docs/meilensteine.md) sind erfüllt; die App läuft live auf einem Oracle-Cloud-Server (Always Free).
Der aktuelle Sprint verbessert das **Design** (Feedback des Betreuers): ruhigere Überschriften, kompakte Gebietsliste,
Gebietsseite in Reitern, Barrierefreiheit, Lade-Platzhalter, einheitlich „Session“.

Details und Issue-Nummern: [docs/ROADMAP.md](docs/ROADMAP.md) · tagesaktuell: [Project Board](https://github.com/users/LehnerRobin/projects/4)

---

## 🧩 Architektur

| Schicht | Technologie |
|---|---|
| **Frontend** | Angular (Standalone Components, Services, JWT-Interceptor, Route Guards) |
| **Backend** | .NET 8 Minimal API, REST, Swagger/OpenAPI |
| **Datenbank** | SQLite über Entity Framework Core (Code-First mit Migrationen) |
| **Authentifizierung** | eigene Benutzerverwaltung mit JWT, Rollen `user` und `admin` |
| **Tests** | Backend: xUnit-Integrationstests (`backend/ClimbConnect.Tests`) · Frontend: Karma/Jasmine (`*.spec.ts`) |
| **Planung** | GitHub Project Board + OpenSpec (`openspec/`: Anforderungen und Szenarien der App) |
| **CI** | GitHub Actions: Build + Tests für Backend und Frontend bei jedem Push / PR |
| **Deployment** | Oracle Cloud Always Free (Docker Compose + Caddy/HTTPS) und lokal Docker Compose (Frontend über nginx + Backend) |

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Deployment: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · Stand & nächste Schritte: [docs/ROADMAP.md](docs/ROADMAP.md)

---

## ⚡ Schnellstart

Voraussetzungen: .NET SDK 8, Node.js 20+, Angular CLI

```bash
git clone https://github.com/LehnerRobin/ClimbConnect.git
cd ClimbConnect

# Backend (Terminal 1) → http://localhost:5004, Swagger: http://localhost:5004/swagger
cd backend/ClimbConnect.API
dotnet run

# Frontend (Terminal 2) → http://localhost:4200
cd frontend
npm install
ng serve
```

Beim ersten Start wird die SQLite-Datenbank automatisch angelegt und mit Testdaten befüllt. Die Login-Daten für die lokale Entwicklung stehen in [docs/SETUP.md](docs/SETUP.md#4-testdaten--login).

**Alternativ mit Docker:**

```bash
cp .env.example .env    # JWT_KEY (mind. 32 Zeichen) und SEED_ADMIN_PASSWORD (mind. 12 Zeichen) eintragen
docker compose up --build
# → http://localhost
```

👉 Ausführliche Anleitung inkl. Konfiguration und häufiger Probleme: **[docs/SETUP.md](docs/SETUP.md)**

**Tests ausführen:**

```bash
dotnet test backend/ClimbConnect.Tests/ClimbConnect.Tests.csproj
cd frontend && npx ng test --watch=false
```

---

## 📁 Projektstruktur

```
ClimbConnect/
├── backend/
│   ├── ClimbConnect.API/      # .NET 8 Minimal API (Models, Endpoints, Services, Migrations)
│   └── ClimbConnect.Tests/    # xUnit-Integrationstests
├── frontend/                  # Angular-App
├── docs/                      # Projektdokumentation (docs/archiv/: frühere Phasen)
├── openspec/                  # Spezifikation (specs/) und geplante Änderungen (changes/)
├── deploy/oracle/             # Server-Setup, Update- und Backup-Skripte
├── tools/topo/                # Hilfsskripte zum Einzeichnen der Topos
├── .github/                   # Issue-Templates, PR-Template, CI- und Monitoring-Workflow
└── docker-compose.yml
```

---

## 📚 Dokumentation

| Dokument | Inhalt |
|---|---|
| [Projektauftrag](docs/Projektauftrag.md) | Ziel, Umfang, Beteiligte, Zeitrahmen, erwartete Ergebnisse |
| [Pitch](docs/pitch.md) | Projektidee und Zielgruppe |
| [Meilensteine](docs/meilensteine.md) | Was der User bei jedem Meilenstein können soll |
| [ER-Diagramm](docs/er-diagram.md) | Datenmodell mit allen Entitäten und Beziehungen |
| [UML-Diagramme](docs/UML_OVERVIEW.md) | Use-Case-, Klassen- und Sequenzdiagramm |
| [Architektur](docs/ARCHITECTURE.md) | Systemübersicht, Rollen, Auth, Grad-Konversion |
| [API-Spezifikation](docs/API_SPEC.md) | REST-Endpunkte (vollständig in Swagger) |
| [Roadmap](docs/ROADMAP.md) | Stand, aktueller Sprint, Backlog, Erledigtes |
| [Setup](docs/SETUP.md) | Lokale Installation und Start |
| [Deployment](docs/DEPLOYMENT.md) | Oracle-Server, Updates, Backups, Störungen |
| [Topo-Workflow](docs/TOPO_WORKFLOW.md) | Wie Wandfotos und Routenlinien entstehen |
| [OpenSpec](openspec/specs/) | Anforderungen mit Szenarien pro Bereich (lebende Spezifikation) |
| [Git-Workflow](docs/GIT_WORKFLOW.md) | Branches, Commits, Pull Requests |
| [Tests](docs/tests/README.md) | Testprotokolle pro Feature |
| [Archiv](docs/archiv/README.md) | Dokumente aus früheren Phasen (erste User Stories, Wireframes, …) |

---

## 🗂️ Projektmanagement

- **Backlog & Sprints:** [Project Board](https://github.com/users/LehnerRobin/projects/4) · erledigte Sprints im [Sprint-Archiv](https://github.com/users/LehnerRobin/projects/5)
- **User Stories:** als [Issues](https://github.com/LehnerRobin/ClimbConnect/issues) mit Akzeptanzkriterien, Story Points und Tasks als Sub-Issues
- **Ablauf:** Issue → OpenSpec-Vorschlag → Freigabe → Feature-Branch + PR → Archivieren ([Git-Workflow](docs/GIT_WORKFLOW.md))
- **Beitragen:** siehe [CONTRIBUTING.md](CONTRIBUTING.md)

---

## 📄 Lizenz

[MIT](LICENSE)
