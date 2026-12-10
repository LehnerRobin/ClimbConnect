## 1. Backend: Mail-Status (#425)

- [x] 1.1 `MailHealthService` (Singleton): letzten Versand merken, Schlüssel lesend bei Brevo prüfen, Ergebnis 1 Stunde cachen
- [x] 1.2 `BrevoEmailSender` meldet Erfolg/Fehler an den Service; ohne Schlüssel liefert der Service `kein_schluessel`
- [x] 1.2b Letzten erfolgreichen Versand in `Data/mail-status.json` speichern; nach 80 Tagen ohne Versand Status `warnung` (`schluessel_laeuft_bald_ab`)
- [x] 1.3 Endpunkt `GET /api/health/mail` (200/503, nur Grund-Code + Zeitpunkt, Rate-Limit)
- [x] 1.4 Tests: alle Grund-Codes inkl. 80-Tage-Warnung und Neustart, Cache (höchstens ein Brevo-Aufruf pro Stunde), keine Adressen/Fehlertexte in der Antwort

## 2. GitHub Action (#426)

- [x] 2.1 Label `störung` im Repo anlegen
- [x] 2.2 `.github/workflows/monitoring.yml`: Zeitplan alle 6 Stunden + `workflow_dispatch`, `permissions: issues: write`
- [x] 2.3 Prüfung mit Wiederholung nach 2 Minuten; Issue anlegen, kommentieren oder schließen
- [x] 2.4 Einmal per Knopfdruck ausführen und Ergebnis prüfen; `docs/DEPLOYMENT.md` ergänzen

## 3. Frontend: Admin-Hinweis (#427)

- [x] 3.1 `admin.service.ts`: `getMailHealth()`
- [x] 3.2 Hinweis-Banner im Admin-Bereich mit verständlichem Text je Grund-Code
- [x] 3.3 Komponenten-Test: Banner bei `gestört`, kein Banner bei `ok`

## 4. Abschluss

- [x] 4.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft (Status ohne Schlüssel = gestört, Banner sichtbar)
