#!/usr/bin/env bash
# Certificat d'origine des contributions (DCO, REQ-GOV-001) : chaque commit de la plage porte un
# Signed-off-by. Les bots de mise à jour des dépendances (*[bot]@users.noreply.github.com) en sont exemptés.
# Usage : check-commits.sh <base> <head>
set -euo pipefail
base="${1:?base}"; head="${2:?head}"
fail=0
for c in $(git rev-list "$base..$head"); do
  author_email="$(git log -1 --format=%ae "$c")"
  [[ "$author_email" == *"[bot]@users.noreply.github.com" ]] && continue
  if ! git log -1 --format=%B "$c" | grep -qE '^Signed-off-by: .+ <.+>$'; then
    echo "::error::$c : Signed-off-by manquant (git commit -s)"; fail=1
  fi
  if grep -qiE '^Co-Authored-By: .*(bot|agent|ai|assistant|noreply@(anthropic|openai))|generated (with|by)|session_[A-Za-z0-9]' <<<"$msg"; then
    echo "::error::$c : attribution d'outil ou d'agent interdite (voir CONTRIBUTING.md)"; fail=1
  fi
done
exit $fail
