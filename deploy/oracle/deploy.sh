#!/usr/bin/env bash
# Automatischer Deploy (#564): wird von GitHub Actions über SSH aufgerufen (Workflow "Deploy").
# Der Deploy-Schlüssel darf am Server NUR dieses Skript starten (Forced Command in
# ~/.ssh/authorized_keys) – siehe docs/DEPLOYMENT.md.
#
# Ablauf: Backup von Datenbank und Bildern → update.sh (git pull + Container neu bauen).
# Bricht das Backup ab, wird nicht deployt.
#
# Alles steht in einer Funktion, die erst am Ende aufgerufen wird: Bash liest das Skript so
# vollständig ein, bevor update.sh per "git pull" eine neue Version dieser Datei holt.
set -euo pipefail

deploy() {
  local dir="$HOME/ClimbConnect/deploy/oracle"
  echo "== Backup vor dem Deploy"
  bash "$dir/backup.sh" deploy
  echo "== Neue Version einspielen"
  bash "$dir/update.sh"
  echo "== Fertig: $(git -C "$HOME/ClimbConnect" log --oneline -1)"
}

deploy
exit 0
