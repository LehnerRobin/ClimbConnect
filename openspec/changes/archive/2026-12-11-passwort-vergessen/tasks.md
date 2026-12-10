## 1. Backend (#435)

- [x] 1.1 `User`: `PasswordResetTokenHash`, `PasswordResetExpiresUtc`, `PasswordChangedUtc` + Migration
- [x] 1.2 `Services/PasswordReset.cs`: Token erzeugen (1 h), Hash, Mail-Text mit Link auf `/passwort-neu?token=…`
- [x] 1.3 `POST /api/auth/forgot-password`: Konto über Adresse suchen, Mail nur an `user.Email`, immer gleiche Antwort, Drosselung 2 Minuten, Rate-Limit
- [x] 1.4 `POST /api/auth/reset-password`: Token prüfen, Passwort setzen (mind. 8 Zeichen), Link löschen, `EmailConfirmed = true`, `PasswordChangedUtc` setzen, neues Token zurückgeben
- [x] 1.5 `CurrentRoleCheck`: Tokens ablehnen, die vor `PasswordChangedUtc` ausgestellt wurden
- [x] 1.6 `SeedData`: Start-Admin nur, wenn es keinen Admin gibt
- [x] 1.7 Tests: alle Szenarien der Spec (registriert/unbekannt, Ablauf, einmalig, Drosselung, alte Anmeldung ungültig, Seed)

## 2. Frontend (#436)

- [x] 2.1 Login-Seite: Link „Passwort vergessen?“
- [x] 2.2 Seite „Passwort vergessen“: Adresse eingeben, neutrale Bestätigung mit Spam-Hinweis
- [x] 2.3 Seite `/passwort-neu`: neues Passwort zweimal, Fehlertexte für abgelaufen/benutzt mit Link „neuen Link anfordern“, danach angemeldet weiter
- [x] 2.4 `auth.service.ts` + Routen; Komponenten-Tests

## 3. Betrieb

- [x] 3.1 Deploy, dann Adresse des Notfall-Admins auf `r.lehner1@students.htl-leonding.ac.at` umstellen (Backup vorher) und Rücksetzen einmal live testen

## 4. Abschluss

- [x] 4.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft (kompletter Ablauf mit Link aus dem Log)
