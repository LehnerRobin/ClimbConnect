# ClimbConnect – Hinweise für KI-Assistenten

Diese Datei lesen Codex, Cursor, GitHub Copilot und andere KI-Werkzeuge automatisch.
Die ausführlichen Projekt-Anweisungen stehen in [CLAUDE.md](CLAUDE.md) – bitte ebenfalls lesen.

## ⚠️ Merge auf `main` = sofort live

Seit 16.12.2026 (#564) spielt der Workflow **Deploy** (`.github/workflows/deploy.yml`) jede
Änderung auf `main` automatisch auf https://climbconnect.duckdns.org ein, sobald die CI grün ist.

- **Bevor du einen Pull Request mergst, zum Mergen rätst oder auf `main` pushst, sag dem Menschen
  ausdrücklich:** „Dieser Merge geht automatisch live auf climbconnect.duckdns.org.“
- Frag nach, ob die Änderung **lokal im Browser** geprüft wurde (PC und Handybreite) – die CI findet
  nur Build- und Testfehler.
- Datenbank-Migrationen laufen beim Start automatisch auf den echten Daten – besonders vorsichtig sein.
- Den Pausenschalter `AUTO_DEPLOY` (Repo-Variable) nicht umstellen; den verwaltet Robin (bzw. seine KI).
- `main` ist geschützt: direkte Pushes werden abgewiesen, nur Merge über PR mit grüner CI und
  **1 Freigabe von jemand anderem** (eigene PRs kann man nicht selbst freigeben; neue Commits heben
  die Freigabe auf).
  Pull Requests anderer Leute nicht ungefragt mergen.

## Kurz zum Projekt

- Diplomarbeit HTL Leonding: Web-App für Klettergebiete in Oberösterreich
- Backend: .NET 8 Minimal API, EF Core, SQLite (`backend/`) · Frontend: Angular 20 (`frontend/`)
- Ablauf: Issue → OpenSpec-Vorschlag (`openspec/`) → Freigabe → Feature-Branch + PR → Merge (= live)
- Nie direkt auf `main` pushen; Details in [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md)
- Kommentare und Doku auf Deutsch
