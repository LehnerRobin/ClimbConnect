# betrieb-ueberwachung Specification

## Purpose

Auffangnetz für den Betrieb: Die App meldet öffentlich (ohne sensible Daten), ob Seite und Mailversand funktionieren. Eine GitHub Action prüft das alle 6 Stunden und meldet Störungen automatisch als Issue; Admins sehen zusätzlich einen Hinweis im Admin-Bereich. Eingeführt mit Story #423.

## Requirements

### Requirement: Status des Mailversands
Das System SHALL unter `GET /api/health/mail` ohne Anmeldung den Zustand des Mailversands als `ok` oder `gestört` melden. Die Antwort MUST nur einen Grund-Code und den Prüfzeitpunkt enthalten und MUST NOT E-Mail-Adressen, Schlüssel oder Fehlertexte des Mail-Dienstes enthalten. Bei `ok` antwortet der Endpunkt mit HTTP 200, bei `gestört` mit HTTP 503.

#### Scenario: Kein Schlüssel eingetragen
- **WHEN** auf dem Server kein Brevo-Schlüssel gesetzt ist
- **THEN** liefert `GET /api/health/mail` HTTP 503 mit `status: "gestört"` und `grund: "kein_schluessel"`

#### Scenario: Schlüssel wird abgelehnt
- **WHEN** Brevo den Schlüssel bei der Prüfung mit 401 oder 403 ablehnt
- **THEN** liefert der Endpunkt HTTP 503 mit `grund: "schluessel_abgelehnt"`

#### Scenario: Letzter Versand fehlgeschlagen
- **WHEN** der letzte Mailversand fehlgeschlagen ist und seitdem kein Versand gelungen ist
- **THEN** liefert der Endpunkt HTTP 503 mit `grund: "versand_fehlgeschlagen"`

#### Scenario: Alles in Ordnung
- **WHEN** ein Schlüssel gesetzt ist, Brevo ihn akzeptiert und der letzte Versand gelungen ist (oder noch keiner stattfand)
- **THEN** liefert der Endpunkt HTTP 200 mit `status: "ok"`

#### Scenario: Keine sensiblen Daten
- **WHEN** der Versand an eine Adresse fehlschlägt
- **THEN** enthält die Antwort weder diese Adresse noch den Fehlertext von Brevo

### Requirement: Vorwarnung vor Abschaltung des Schlüssels
Das System SHALL den Zeitpunkt des letzten erfolgreichen Mailversands dauerhaft speichern und den Status `warnung` mit Grund `schluessel_laeuft_bald_ab` melden, wenn seit 80 Tagen keine Mail erfolgreich verschickt wurde. Bei `warnung` antwortet der Endpunkt mit HTTP 200.

#### Scenario: 80 Tage ohne Versand
- **WHEN** der letzte erfolgreiche Versand 80 Tage oder länger zurückliegt und sonst alles in Ordnung ist
- **THEN** liefert `GET /api/health/mail` HTTP 200 mit `status: "warnung"` und `grund: "schluessel_laeuft_bald_ab"`

#### Scenario: Neustart der App
- **WHEN** die App neu gestartet wird
- **THEN** bleibt der Zeitpunkt des letzten erfolgreichen Versands erhalten

### Requirement: Schonende Prüfung des Schlüssels
Das System SHALL den Brevo-Schlüssel ohne Versand einer E-Mail prüfen und das Ergebnis höchstens einmal pro Stunde neu ermitteln.

#### Scenario: Viele Aufrufe hintereinander
- **WHEN** `GET /api/health/mail` innerhalb einer Stunde mehrfach aufgerufen wird
- **THEN** fragt das Backend Brevo in dieser Stunde höchstens einmal an

### Requirement: Automatische Störungsmeldung
Ein geplanter GitHub-Actions-Workflow SHALL alle 6 Stunden `GET /api/health` und `GET /api/health/mail` der Live-Seite prüfen. Bei einer Störung, die sich nach einer zweiten Prüfung bestätigt, MUST er ein GitHub-Issue mit Label `störung` anlegen oder ein bereits offenes Störungs-Issue kommentieren. Läuft wieder alles, MUST er das offene Störungs-Issue mit einem Kommentar schließen. Der Workflow MUST ohne zusätzliche Geheimnisse auskommen.

#### Scenario: Mailversand fällt aus
- **WHEN** `GET /api/health/mail` bei zwei Prüfungen im Abstand von 2 Minuten HTTP 503 liefert und kein Störungs-Issue offen ist
- **THEN** legt der Workflow ein Issue „Störung: Mailversand“ mit Label `störung` und dem Grund-Code an

#### Scenario: Seite nicht erreichbar
- **WHEN** `GET /api/health` nicht mit HTTP 200 antwortet
- **THEN** legt der Workflow ein Issue „Störung: Seite nicht erreichbar“ an

#### Scenario: Vorwarnung
- **WHEN** `GET /api/health/mail` `status: "warnung"` meldet und kein Warn-Issue offen ist
- **THEN** legt der Workflow ein Issue „Warnung: Brevo-Schlüssel läuft bald ab“ mit Label `störung` an

#### Scenario: Störung dauert an
- **WHEN** bereits ein offenes Störungs-Issue für denselben Bereich existiert
- **THEN** ergänzt der Workflow nur einen Kommentar und legt kein zweites Issue an

#### Scenario: Störung behoben
- **WHEN** beide Prüfungen wieder erfolgreich sind und ein Störungs-Issue offen ist
- **THEN** schließt der Workflow das Issue mit dem Kommentar „wieder in Ordnung“

### Requirement: Hinweis im Admin-Bereich
Der Admin-Bereich SHALL einen deutlich sichtbaren Hinweis zeigen, solange der Mailversand gestört ist.

#### Scenario: Admin öffnet den Admin-Bereich bei Störung
- **WHEN** ein Admin den Admin-Bereich öffnet und `GET /api/health/mail` `gestört` meldet
- **THEN** sieht er den Hinweis „Mailversand gestört – neue Konten können ihre E-Mail nicht bestätigen“ samt Grund in verständlichen Worten

#### Scenario: Kein Hinweis im Normalbetrieb
- **WHEN** der Status `ok` ist
- **THEN** wird kein Hinweis angezeigt
