# auth-rollen Specification

## Purpose
Registrierung, Login und Rollen (user, admin) – Grundlage für alle Berechtigungen der App.

## Requirements

### Requirement: JWT-Login mit Rollen
Das System SHALL Benutzer per E-Mail und Passwort anmelden und ein JWT mit der Rolle `user` oder `admin` ausstellen.

#### Scenario: Falsches Passwort
- **WHEN** ein Benutzer ein falsches Passwort eingibt
- **THEN** wird kein Token ausgestellt und eine Fehlermeldung angezeigt
