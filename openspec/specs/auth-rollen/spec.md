# auth-rollen Specification

## Purpose
Registrierung, Login und Rollen (user, admin) – Grundlage für alle Berechtigungen der App.

## Requirements

### Requirement: JWT-Login mit Rollen
Das System SHALL Benutzer per E-Mail und Passwort anmelden und ein JWT mit der Rolle `user` oder `admin` ausstellen.

#### Scenario: Falsches Passwort
- **WHEN** ein Benutzer ein falsches Passwort eingibt
- **THEN** wird kein Token ausgestellt und eine Fehlermeldung angezeigt

### Requirement: Passwort per E-Mail-Link zurücksetzen
Das System SHALL Benutzer:innen erlauben, ein vergessenes Passwort über einen Link per E-Mail neu zu setzen. Die Mail MUST ausschließlich an die E-Mail-Adresse geschickt werden, mit der das Konto registriert ist. Die Antwort auf den Antrag MUST für registrierte und unbekannte Adressen gleich sein. Der Link MUST nach 1 Stunde ablaufen und darf nur einmal verwendet werden.

#### Scenario: Antrag für ein registriertes Konto
- **WHEN** jemand auf „Passwort vergessen“ die Adresse eines bestehenden Kontos eingibt
- **THEN** bekommt die im Konto gespeicherte Adresse eine E-Mail mit einem Rücksetz-Link
- **AND** die Seite zeigt „Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs.“

#### Scenario: Unbekannte Adresse
- **WHEN** jemand eine Adresse eingibt, zu der es kein Konto gibt
- **THEN** wird keine E-Mail verschickt
- **AND** die Antwort ist dieselbe wie bei einem registrierten Konto

#### Scenario: Neues Passwort setzen
- **WHEN** jemand über einen gültigen Link ein neues Passwort mit mindestens 8 Zeichen setzt
- **THEN** gilt ab sofort nur noch das neue Passwort, er ist direkt angemeldet und der Link ist ungültig

#### Scenario: Abgelaufener oder benutzter Link
- **WHEN** ein Link älter als 1 Stunde ist oder schon verwendet wurde
- **THEN** wird das Passwort nicht geändert und die Seite erklärt, dass ein neuer Link angefordert werden muss

#### Scenario: Andere Anmeldungen werden beendet
- **WHEN** das Passwort zurückgesetzt wurde
- **THEN** werden Anmeldungen, die vorher auf anderen Geräten bestanden, beim nächsten Aufruf abgelehnt

#### Scenario: Mehrfache Anträge
- **WHEN** für dasselbe Konto innerhalb von 2 Minuten erneut ein Link angefordert wird
- **THEN** wird keine weitere E-Mail verschickt, die Antwort bleibt gleich

### Requirement: Notfall-Admin nur ohne vorhandenen Admin anlegen
Das System SHALL beim Start nur dann automatisch ein Admin-Konto anlegen, wenn es noch keinen Benutzer mit der Rolle `admin` gibt.

#### Scenario: Adresse des Start-Admins geändert
- **WHEN** die Adresse des Start-Admins geändert wurde und die App neu startet
- **THEN** wird kein zusätzliches Admin-Konto angelegt

#### Scenario: Leere Datenbank
- **WHEN** die App mit leerer Datenbank startet
- **THEN** wird wie bisher der Start-Admin mit dem Passwort aus `Seed:AdminPassword` angelegt
