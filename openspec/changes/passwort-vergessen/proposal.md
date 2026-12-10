## Why

Die App hat kein „Passwort vergessen“. Am 10.12.2026 kamen Robin und Faru nicht in ihre Konten – wer sein Passwort verliert, kommt nur über einen Eingriff direkt in der Datenbank wieder hinein. Seit der Mailversand über Brevo läuft und überwacht wird (#423), kann die App einen sicheren Rücksetz-Link per E-Mail schicken.

Issue: #433 (User Story), Tasks #434–#436.

## What Changes

- Login-Seite: Link „Passwort vergessen?“ → Seite, auf der man seine E-Mail-Adresse eingibt.
- `POST /api/auth/forgot-password`: Gibt es ein Konto mit **genau dieser** Adresse, bekommt **diese registrierte Adresse** eine Mail mit einem Rücksetz-Link (1 Stunde gültig, nur einmal verwendbar). Die Antwort ist immer gleich – sie verrät nie, ob eine Adresse registriert ist.
- `POST /api/auth/reset-password`: Mit gültigem Link wird ein neues Passwort gesetzt (mind. 8 Zeichen). Danach ist der Link ungültig, alle bisherigen Anmeldungen (auf anderen Geräten) werden beendet und die E-Mail gilt als bestätigt.
- Frontend-Seite `/passwort-neu?token=…` zum Setzen des neuen Passworts.
- Notfall-Admin: Der Start-Admin wird nur noch angelegt, wenn es **noch gar keinen Admin** gibt (bisher: wenn es kein Konto `admin@climbconnect.at` gibt). Danach kann seine Adresse auf eine echte Team-Adresse (Robins Schuladresse) umgestellt werden, damit auch der Notfall-Admin sein Passwort per Mail zurücksetzen kann.

**Nicht Teil der Änderung:**
- Kein Passwort ändern im eingeloggten Profil („altes + neues Passwort“) – eigene Story, falls gewünscht
- Keine Zwei-Faktor-Anmeldung, kein Login per Magic-Link
- Keine Änderung der E-Mail-Adresse durch Benutzer selbst
- Admins können Passwörter anderer nicht sehen oder setzen

## Capabilities

### New Capabilities
(keine)

### Modified Capabilities
- `auth-rollen`: neue Anforderungen „Passwort per E-Mail-Link zurücksetzen“ und „Notfall-Admin nur ohne vorhandenen Admin anlegen“.

## Impact

- Backend: `Models/User.cs` (Felder für Rücksetz-Token und Zeitpunkt der letzten Passwortänderung) + Migration, neue `Services/PasswordReset.cs`, `Extensions/AuthEndpoints.cs`, `Services/CurrentRoleCheck.cs` (alte Anmeldungen ungültig), `Data/SeedData.cs`, Tests
- Frontend: Login-Seite (Link), neue Seiten „Passwort vergessen“ und „Neues Passwort“, `auth.service.ts`, Routen, Tests
- Betrieb: nach dem Deploy Adresse des Notfall-Admins auf `r.lehner1@students.htl-leonding.ac.at` umstellen (einmalig, direkt in der Datenbank)
