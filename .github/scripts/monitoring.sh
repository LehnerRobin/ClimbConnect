#!/usr/bin/env bash
# Überwachung der Live-Seite (#426, OpenSpec mail-auffangnetz).
# Prüft /api/health und /api/health/mail. Bei einer Störung wird ein GitHub-Issue mit Label
# "störung" angelegt (GitHub benachrichtigt dann das Team), bei Erholung wieder geschlossen.
# Braucht nur GH_TOKEN (eingebautes GITHUB_TOKEN) – kein zusätzliches Geheimnis.
#
# Variablen: SITE (Basis-URL), RETRY_DELAY (Sekunden bis zur 2. Prüfung, Standard 120),
#            DRY_RUN=1 (nur anzeigen, keine Issues anfassen – zum lokalen Testen)
set -uo pipefail

SITE="${SITE:-https://climbconnect.duckdns.org}"
RETRY_DELAY="${RETRY_DELAY:-120}"
DRY_RUN="${DRY_RUN:-0}"
LABEL="störung"

TITLE_SITE="Störung: Seite nicht erreichbar"
TITLE_MAIL="Störung: Mailversand"
TITLE_WARN="Warnung: Brevo-Schlüssel läuft bald ab"

# Ergebnis einer Prüfung in globalen Variablen: SITE_OK, MAIL_STATE (ok|warnung|gestört|unbekannt), MAIL_GRUND
check() {
  local code body
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$SITE/api/health"); code="${code:-000}"
  SITE_OK=0; [ "$code" = "200" ] && SITE_OK=1
  SITE_CODE="$code"

  MAIL_STATE="unbekannt"; MAIL_GRUND=""
  [ "$SITE_OK" = 1 ] || return 0
  body=$(curl -s --max-time 30 -w '\n%{http_code}' "$SITE/api/health/mail" || printf '\n000')
  code=$(printf '%s' "$body" | tail -n1)
  body=$(printf '%s' "$body" | sed '$d')
  case "$code" in
    200|503)
      MAIL_STATE=$(printf '%s' "$body" | jq -r '.status // "unbekannt"' 2>/dev/null || echo unbekannt)
      MAIL_GRUND=$(printf '%s' "$body" | jq -r '.grund // ""' 2>/dev/null || echo "") ;;
    429) MAIL_STATE="unbekannt" ;;                       # Rate-Limit: diesmal keine Aussage
    *)   MAIL_STATE="gestört"; MAIL_GRUND="status_endpunkt_http_$code" ;;
  esac
}

# Offenes Issue mit genau diesem Titel suchen
find_issue() {
  gh issue list --label "$LABEL" --state open --limit 50 --json number,title \
    -q ".[] | select(.title == \"$1\") | .number" | head -n1
}

# report <titel> <problem 0|1> <text>
report() {
  local title="$1" problem="$2" text="$3" nr
  nr=$(find_issue "$title")
  if [ "$problem" = 1 ]; then
    if [ -n "$nr" ]; then
      echo "→ #$nr besteht weiter: $text"
      [ "$DRY_RUN" = 1 ] || gh issue comment "$nr" --body "Weiterhin: $text ($(date -u '+%d.%m.%Y %H:%M') UTC)" >/dev/null
    else
      echo "→ NEUES Issue „$title“: $text"
      [ "$DRY_RUN" = 1 ] || gh issue create --title "$title" --label "$LABEL" --body "$(issue_body "$text")" >/dev/null
    fi
  elif [ -n "$nr" ]; then
    echo "→ #$nr wieder in Ordnung, wird geschlossen"
    [ "$DRY_RUN" = 1 ] || gh issue close "$nr" --comment "Wieder in Ordnung ($(date -u '+%d.%m.%Y %H:%M') UTC)." >/dev/null
  else
    echo "✓ $title: kein Problem"
  fi
}

issue_body() {
  cat <<BODY
Automatisch gemeldet von der Überwachung (Workflow „Monitoring“, alle 6 Stunden).

**Befund:** $1

**Was tun?** Siehe \`docs/DEPLOYMENT.md\` → „Überwachung“ und „Fehlersuche“.
Häufigste Ursachen:
- \`kein_schluessel\` / \`schluessel_abgelehnt\`: Brevo-Schlüssel fehlt, abgelaufen oder gelöscht → in Brevo neuen Schlüssel erzeugen, in \`~/ClimbConnect/.env\` eintragen, App neu starten
- \`schluessel_laeuft_bald_ab\`: seit 80 Tagen keine Mail verschickt → eine Mail auslösen (z. B. Test-Registrierung), sonst schaltet Brevo den Schlüssel nach 90 Tagen ab
- Seite nicht erreichbar: Server/Container prüfen (\`docker compose ps\`)

Das Issue wird automatisch geschlossen, sobald wieder alles in Ordnung ist.
BODY
}

check
if [ "$SITE_OK" = 0 ] || [ "$MAIL_STATE" = "gestört" ]; then
  echo "Auffällig (Seite $SITE_CODE, Mail $MAIL_STATE $MAIL_GRUND) – zweite Prüfung in ${RETRY_DELAY}s"
  sleep "$RETRY_DELAY"
  check
fi
echo "Seite: HTTP $SITE_CODE · Mail: $MAIL_STATE ${MAIL_GRUND}"

report "$TITLE_SITE" "$([ "$SITE_OK" = 0 ] && echo 1 || echo 0)" "Seite antwortet mit HTTP $SITE_CODE"
# Mail nur bewerten, wenn die Seite erreichbar war und eine Aussage möglich ist
if [ "$SITE_OK" = 1 ] && [ "$MAIL_STATE" != "unbekannt" ]; then
  report "$TITLE_MAIL" "$([ "$MAIL_STATE" = "gestört" ] && echo 1 || echo 0)" "Mailversand gestört, Grund: \`$MAIL_GRUND\`"
  report "$TITLE_WARN" "$([ "$MAIL_STATE" = "warnung" ] && echo 1 || echo 0)" "Seit 80 Tagen keine Mail verschickt (\`$MAIL_GRUND\`)"
fi
