## 1. Backend: Mail-Status (#425)

- [ ] 1.1 `MailHealthService` (Singleton): letzten Versand merken, Schlüssel lesend bei Brevo prüfen, Ergebnis 1 Stunde cachen
- [ ] 1.2 `BrevoEmailSender` meldet Erfolg/Fehler an den Service; ohne Schlüssel liefert der Service `kein_schluessel`
- [ ] 1.3 Endpunkt `GET /api/health/mail` (200/503, nur Grund-Code + Zeitpunkt, Rate-Limit)
- [ ] 1.4 Tests: alle Grund-Codes, Cache (höchstens ein Brevo-Aufruf pro Stunde), keine Adressen/Fehlertexte in der Antwort

## 2. GitHub Action (#426)

- [ ] 2.1 Label `störung` im Repo anlegen
- [ ] 2.2 `.github/workflows/monitoring.yml`: Zeitplan alle 6 Stunden + `workflow_dispatch`, `permissions: issues: write`
- [ ] 2.3 Prüfung mit Wiederholung nach 2 Minuten; Issue anlegen, kommentieren oder schließen
- [ ] 2.4 Einmal per Knopfdruck ausführen und Ergebnis prüfen; `docs/DEPLOYMENT.md` ergänzen

## 3. Frontend: Admin-Hinweis (#427)

- [ ] 3.1 `admin.service.ts`: `getMailHealth()`
- [ ] 3.2 Hinweis-Banner im Admin-Bereich mit verständlichem Text je Grund-Code
- [ ] 3.3 Komponenten-Test: Banner bei `gestört`, kein Banner bei `ok`

## 4. Abschluss

- [ ] 4.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft (Status ohne Schlüssel = gestört, Banner sichtbar)
