# Git- und Branch-Workflow – ClimbConnect

## Grundregel

**Nie direkt auf `main` pushen.** Jede Änderung läuft über einen Feature-Branch
und einen Pull Request.

> **Seit 17.12.2026 erzwingt GitHub das** (Ruleset „main schützen“ unter Settings → Rules):
> direkte Pushes auf `main` werden abgewiesen, gemergt wird nur über einen Pull Request, und
> dort müssen die CI-Prüfungen „Backend (Build + Tests)“ und „Frontend (Build + Tests)“ grün
> sein. Force-Push und Löschen von `main` sind gesperrt. Das gilt für alle, auch für Admins.
>
> **Jeder Pull Request braucht 1 Freigabe von jemand anderem** (GitHub → PR → *Files changed* →
> *Review changes* → *Approve*). Den eigenen PR kann man nicht selbst freigeben. Kommen nach der
> Freigabe noch Commits dazu, verfällt sie und der neue Stand muss wieder freigegeben werden.
> **Fremde Pull Requests nicht ungefragt mergen** – kurz beim Ersteller nachfragen, ob er fertig ist.

> **Merge auf `main` = live.** Sobald die CI nach dem Merge grün ist, spielt der Workflow
> *Deploy* die neue Version automatisch auf https://climbconnect.duckdns.org ein (#564).
> Deshalb vor dem Merge **lokal im Browser ausprobieren** (PC und Handybreite) – die CI findet
> nur Build- und Testfehler, nicht, wie etwas aussieht. Vor Präsentationen kann der automatische
> Deploy pausiert werden (`AUTO_DEPLOY` = `off`, siehe [DEPLOYMENT.md](DEPLOYMENT.md#neue-version-einspielen)).

## Planung: Issue → OpenSpec → Board (seit Sprint 4)

Jede neue Änderung wird **zuerst geplant, dann programmiert** (Feedback Professor, 04.12.2026):

1. **GitHub-Issue** als User Story: „Als … möchte ich …, damit …“ mit Akzeptanzkriterien.
   Tasks hängen als **Sub-Issues** an der Story.
2. **OpenSpec-Change** anlegen (in Claude Code): `/openspec-propose <name>` erzeugt
   `openspec/changes/<name>/` mit `proposal.md`, `specs/`, `design.md` (falls nötig), `tasks.md`.
3. **Review:** Das Team liest `proposal.md` und `specs/` und gibt frei (oder korrigiert).
4. **Umsetzen:** `/openspec-apply-change` auf einem Feature-Branch (siehe unten), Pull Request.
5. **Nach dem Merge:** `/openspec-archive-change` → Anforderungen landen dauerhaft in
   `openspec/specs/` (die lebende Spezifikation der App), der Change wandert nach `openspec/changes/archive/`.

Kleine Bugfixes ohne neues Verhalten brauchen keinen OpenSpec-Change.

### Project Board

| Spalte | Inhalt |
|---|---|
| Sprint Backlog (User Storys) | alle geplanten User Storys |
| Next Sprint | Storys für den nächsten Sprint |
| Current Sprint | Storys des laufenden Sprints |
| To Do (Tasks or Spikes) | Tasks/Sub-Issues, die bereit sind |
| In progress | Branch/Draft-PR existiert |
| In review | PR ist bereit, wartet auf Merge |
| Done | gemergt / erledigt |

Das zweite Board **Sprint Archiv** zeigt pro Sprint, was erledigt wurde.

### Branches aufräumen

- Gemergte Branches löscht GitHub automatisch (Einstellung „Automatically delete head branches“).
- Lokal: `git fetch --prune` und `git branch --merged main` → gemergte mit `git branch -d` löschen.
- Ein Branch lebt nur, solange sein PR offen ist.

## Branch-Konvention

| Prefix     | Wann verwenden                          | Beispiel                        |
|------------|------------------------------------------|---------------------------------|
| `feat/`    | Neues Feature                            | `feat/favoriten-localStorage`   |
| `fix/`     | Bugfix                                   | `fix/bugs-153-152-155`          |
| `refactor/`| Code-Umbau ohne neue Funktionalität      | `refactor/program-cs-aufteilen` |
| `docs/`    | Nur Dokumentation                        | `docs/architecture-update`      |
| `test/`    | Tests hinzufügen                         | `test/integrationstests`        |

Branch-Namen in Kleinbuchstaben, Worte mit Bindestrich getrennt.

## Workflow Schritt für Schritt

```
1. main aktualisieren
   git checkout main
   git pull origin main

2. Feature-Branch erstellen
   git checkout -b feat/mein-feature

3. Implementieren, committen
   git add <dateien>
   git commit -m "feat: kurze Beschreibung (closes #123)"

4. Pushen
   git push origin feat/mein-feature

5. Pull Request auf GitHub erstellen
   → Base: main  ←  Compare: feat/mein-feature
   → Titel: aussagekräftig, Issue-Nummer im Body
   → Review abwarten, dann mergen (→ geht automatisch live)

6. Branch nach Merge löschen (GitHub macht das automatisch)
```

## Commit-Messages

Format: `<typ>: <kurze Beschreibung> [(closes #NNN)]`

| Typ        | Bedeutung                              |
|------------|----------------------------------------|
| `feat`     | Neues Feature                          |
| `fix`      | Bugfix                                 |
| `refactor` | Umbau ohne funktionale Änderung        |
| `docs`     | Nur Dokumentation                      |
| `test`     | Tests hinzufügen oder reparieren       |
| `chore`    | Build, Abhängigkeiten, Konfiguration   |

Beispiele:
```
feat: Favoriten-System mit localStorage (closes #93)
fix: bevorzugte Gradskala in PublicProfile verwenden (closes #155)
refactor: Program.cs in separate Endpoint-Klassen aufteilen
docs: ARCHITECTURE.md und GIT_WORKFLOW.md vervollständigen
```

## Beispiel-Pull-Request

**Titel:** `feat: Termin-Detail inline aufklappen (closes #159)`

**Body:**
```markdown
## Was wurde gemacht
- Klick auf Termin klappt Detail mit Teilnehmerliste und Ø Grad auf
- GET /api/appointments/{id} wird beim ersten Aufklappen geladen und gecacht

## Test plan
- [ ] Termin aufklappen → Teilnehmerliste sichtbar
- [ ] Durchschnittsgrad erscheint wenn Teilnehmer Begehungen haben
```

## Wichtige Regeln

- Kein `--force`-Push auf `main`
- Kein `git commit --no-verify` (Hooks nicht umgehen)
- Branches **immer** von aktuellem `main` abzweigen
- Issue-Nummern in Commit-Messages → GitHub schließt Issues automatisch beim Merge
