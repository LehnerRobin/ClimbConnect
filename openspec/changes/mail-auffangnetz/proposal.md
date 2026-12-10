## Why

Am 10.12.2026 bekam Faru beim Registrieren keine Bestätigungs-Mail: Auf dem Server war kein Brevo-Schlüssel eingetragen, die App hat die Mails nur ins Log geschrieben – und niemand hat es bemerkt. Brevo schaltet den Schlüssel außerdem nach 90 Tagen ohne Nutzung bzw. am 10.12.2027 ab. Ohne Auffangnetz bleiben neue Nutzer still an der E-Mail-Bestätigung hängen.

Issue: #423 (User Story), Tasks #424–#427.

## What Changes

- Neuer öffentlicher Status-Endpunkt `GET /api/health/mail`: meldet nur `ok` oder `gestört` samt Grund-Code (`kein_schluessel`, `schluessel_abgelehnt`, `versand_fehlgeschlagen`) – keine Adressen, keine Fehlertexte von Brevo, kein Schlüssel.
- Das Backend merkt sich das Ergebnis des letzten Mailversands und prüft den Brevo-Schlüssel mit einer lesenden Anfrage (ohne eine Mail zu verschicken), höchstens einmal pro Stunde.
- Neuer GitHub-Actions-Workflow `monitoring.yml`: läuft alle 6 Stunden (und per Knopfdruck), prüft `GET /api/health` und `GET /api/health/mail`. Bei einer Störung legt er ein Issue „Störung: …“ mit Label `störung` an (GitHub schickt dem Team eine Mail); ist schon eines offen, kommt nur ein Kommentar dazu. Läuft wieder alles, schließt er das Issue mit Kommentar.
- Admin-Bereich: roter Hinweis „Mailversand gestört – neue Konten können ihre E-Mail nicht bestätigen“, solange der Status `gestört` ist.

**Nicht Teil der Änderung:**
- Kein „Passwort vergessen“ (eigene Story)
- Keine Benachrichtigung per SMS, Push oder Messenger und kein zusätzlicher Überwachungsdienst
- Keine Überwachung von Wetter-API, Speicherplatz oder Backups
- Kein automatischer Wechsel auf einen anderen Mail-Dienst

## Capabilities

### New Capabilities
- `betrieb-ueberwachung`: Status des Mailversands und der Seite, automatische Störungsmeldung als GitHub-Issue, Hinweis im Admin-Bereich.

### Modified Capabilities
(keine)

## Impact

- Backend: `Services/EmailSender.cs` (Ergebnis merken), neuer `MailHealthService`, `Program.cs` (Endpunkt), Tests in `ClimbConnect.Tests`
- CI: neue Datei `.github/workflows/monitoring.yml` (nutzt nur das eingebaute `GITHUB_TOKEN`, kein neues Geheimnis)
- Frontend: Admin-Seite + `admin.service.ts`
- Betrieb: Label `störung` im Repo anlegen
