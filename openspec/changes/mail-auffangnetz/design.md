## Context

Mails verschickt die App über `IEmailSender`: `BrevoEmailSender`, wenn `Brevo:ApiKey` gesetzt ist, sonst `LogEmailSender` (schreibt nur ins Log). Versandfehler werden bei der Registrierung abgefangen und geloggt (`TrySendAsync`), damit die Registrierung nicht scheitert. Dadurch fällt ein Ausfall nur auf, wenn jemand die Server-Logs liest. Es gibt bereits `GET /api/health` (liefert `{ status: "ok" }`) und eine CI in GitHub Actions.

## Goals / Non-Goals

**Goals:**
- Ausfall des Mailversands oder der Seite wird spätestens nach 6 Stunden gemeldet – ohne neuen Dienst und ohne neues Geheimnis
- Der Status verrät nichts Sensibles (öffentlich erreichbar)
- Die regelmäßige Prüfung hält den Brevo-Schlüssel zusätzlich „in Benutzung“

**Non-Goals:**
- Echtzeit-Alarm (6 Stunden Verzögerung sind für ein Schulprojekt ausreichend)
- Zustellbarkeit beim Empfänger messen (Spam-Ordner kann die App nicht sehen)

## Decisions

1. **Status im Backend: `MailHealthService` (Singleton).**
   - `BrevoEmailSender` meldet nach jedem Versand Erfolg/Fehler an den Service (Zeitpunkt + Erfolg, kein Fehlertext).
   - Ist kein Schlüssel gesetzt → sofort `kein_schluessel`.
   - Sonst prüft der Service den Schlüssel mit `GET https://api.brevo.com/v3/smtp/statistics/aggregatedReport` (lesend, verschickt nichts). 401/403 → `schluessel_abgelehnt`. Ergebnis wird 1 Stunde zwischengespeichert, damit Aufrufe von außen Brevo nicht belasten.
   - War der letzte Versand fehlgeschlagen (und danach keiner erfolgreich) → `versand_fehlgeschlagen`.
   - Netzwerkfehler zu Brevo zählen als `gestört` mit Grund `brevo_nicht_erreichbar`.
   - *Alternative verworfen:* Test-Mail verschicken – würde Postfächer füllen und das Tageskontingent (300) belasten.

2. **Endpunkt `GET /api/health/mail`**, ohne Login, mit Rate-Limit. Antwort `{ status: "ok" | "gestört", grund?: string, geprueftUm: string }`. HTTP 200 bei ok, 503 bei gestört (so kann der Workflow einfach den Statuscode prüfen).

3. **Melden über GitHub-Issues statt E-Mail.** Wenn der Mailversand kaputt ist, wäre eine Warn-Mail über denselben Weg nutzlos. GitHub schickt bei neuen Issues ohnehin Benachrichtigungen an alle, die das Repo beobachten. Der Workflow nutzt `gh` mit `GITHUB_TOKEN` (`permissions: issues: write`), braucht also kein zusätzliches Geheimnis.
   - Doppelte Issues vermeiden: offenes Issue mit Label `störung` suchen → nur kommentieren.
   - Zwei Prüfungen: Seite (`/api/health`) und Mail (`/api/health/mail`), jeweils eigener Titel.

4. **Admin-Hinweis** liest denselben Endpunkt beim Öffnen des Admin-Bereichs. Kein Polling.

## Risks / Trade-offs

- [Geplante Workflows deaktiviert GitHub nach 60 Tagen ohne Repo-Aktivität] → Im Projekt wird laufend committet; zusätzlich in `docs/DEPLOYMENT.md` vermerken.
- [Der lesende Brevo-Aufruf zählt eventuell nicht als „Nutzung“ für die 90-Tage-Regel] → Offen, siehe unten; das Auffangnetz meldet den abgeschalteten Schlüssel trotzdem spätestens 6 Stunden später.
- [Brevo-Ausfall kurz während der Prüfung erzeugt ein Issue] → Workflow prüft bei `gestört` nach 2 Minuten ein zweites Mal, erst dann wird gemeldet.
- [Öffentlicher Endpunkt könnte missbraucht werden, um Brevo-Aufrufe auszulösen] → Ergebnis 1 Stunde im Cache + Rate-Limit.

5. **Vorwarnung nach 80 Tagen (Entscheidung Robin, Review #428).** Der Zeitpunkt des letzten erfolgreichen Versands wird in `Data/mail-status.json` gespeichert (liegt auf dem Daten-Volume, überlebt Neustarts und Updates). Gab es 80 Tage lang keinen erfolgreichen Versand, meldet der Status `warnung` mit Grund `schluessel_laeuft_bald_ab` (HTTP 200 – noch funktioniert alles). Ohne bisherigen Versand zählt ab dem ersten Start mit dieser Funktion. Der Workflow legt dafür ein Issue „Warnung: Brevo-Schlüssel läuft bald ab“ an.
   - *Alternative verworfen:* eine Datenbanktabelle – eine Migration nur für zwei Zeitstempel ist zu viel.

## Open Questions

(keine – die Vorwarnung wurde im Review mit „ja, nach 80 Tagen“ entschieden)
