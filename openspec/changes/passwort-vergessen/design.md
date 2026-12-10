## Context

Für die E-Mail-Bestätigung (#243) gibt es schon ein bewährtes Muster: zufälliger Token, in der Datenbank nur als SHA-256-Hash mit Ablaufzeit gespeichert, Link auf eine Frontend-Seite, Antwort von „erneut senden“ verrät nicht, ob die Adresse existiert, Rate-Limit `auth`. Anmeldungen sind JWTs; `CurrentRoleCheck` liest bei jeder Anfrage die aktuelle Rolle aus der Datenbank. Der Start-Admin wird in `SeedData.InitAsync` angelegt, solange kein Konto `admin@climbconnect.at` existiert.

## Goals / Non-Goals

**Goals:**
- Passwort selbst per Mail-Link zurücksetzen – nur über die registrierte Adresse
- Kein Hinweis, welche Adressen registriert sind
- Nach dem Zurücksetzen sind alte Anmeldungen ungültig (falls jemand anderes eingeloggt war)

**Non-Goals:**
- Passwort im Profil ändern, 2FA (siehe proposal)

## Decisions

1. **Eigene Felder statt Wiederverwendung der Bestätigungs-Felder:** `PasswordResetTokenHash`, `PasswordResetExpiresUtc`, `PasswordChangedUtc` am `User` (eine Migration). So stören sich Bestätigungs- und Rücksetz-Link nicht gegenseitig.
2. **Empfänger kommt immer aus der Datenbank.** Gesucht wird das Konto über die eingegebene Adresse (klein geschrieben, getrimmt – wie beim Login); verschickt wird an `user.Email`. Ohne Treffer wird nichts verschickt, die Antwort ist trotzdem dieselbe („Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs.“).
3. **Token:** 32 Zufallsbytes, Base64Url, nur Hash gespeichert, **1 Stunde** gültig (kürzer als die 24 h der Bestätigung, weil ein Rücksetz-Link mehr Macht hat). Ein neuer Antrag ersetzt den alten Link. Nach Verwendung werden Hash und Ablauf gelöscht.
4. **Alte Anmeldungen beenden:** Beim Zurücksetzen wird `PasswordChangedUtc` gesetzt. `CurrentRoleCheck` lehnt Tokens ab, die vor diesem Zeitpunkt ausgestellt wurden (`iat`-Claim). Wer gerade das Passwort neu gesetzt hat, bekommt sofort ein neues Token zurück und ist angemeldet.
   - *Alternative verworfen:* Token-Sperrliste – mehr Aufwand, gleiche Wirkung.
5. **E-Mail gilt als bestätigt:** Wer den Link aus dem Postfach anklickt, beweist, dass ihm die Adresse gehört – `EmailConfirmed = true`.
6. **Notfall-Admin:** `SeedData` legt den Start-Admin nur an, wenn es **keinen** Benutzer mit Rolle `admin` gibt. Damit kann die Adresse des Start-Admins geändert werden, ohne dass beim nächsten Start ein zweiter entsteht.
7. **Rate-Limit** `auth` auf beiden Endpunkten; die Rücksetz-Mail wird höchstens alle 2 Minuten pro Konto neu verschickt (Schutz davor, jemandes Postfach zu fluten).

## Risks / Trade-offs

- [Mail landet im Spam] → Hinweis auf der Seite „Schau auch im Spam-Ordner“; Mailversand ist über #423 überwacht.
- [Jemand kennt die Adresse eines anderen und löst Mails aus] → Mail geht nur an den Kontoinhaber, Drosselung 2 Minuten, Link ohne Wirkung, solange er nicht angeklickt wird.
- [Bestehende Anmeldungen ohne `iat`] → Tokens ohne `iat` gelten nur als ungültig, wenn `PasswordChangedUtc` gesetzt ist; für alle anderen Konten ändert sich nichts.

## Migration Plan

1. Deploy (Migration läuft beim Start automatisch).
2. Einmalig: Adresse des Notfall-Admins in der Datenbank auf `r.lehner1@students.htl-leonding.ac.at` setzen (vorher Backup), danach Rücksetzen einmal mit dieser Adresse testen.

## Open Questions

(keine)
