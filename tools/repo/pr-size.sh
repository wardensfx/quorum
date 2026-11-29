#!/usr/bin/env bash
# Avertit au-delà de 400 lignes modifiées hors tests/fixtures/docs, bloque au-delà de 800.
set -euo pipefail
base="${1:?base}"; head="${2:?head}"
n=$(git diff --numstat "$base...$head" -- . \
  ':(exclude)**/*.test.*' ':(exclude)**/*.spec.*' ':(exclude)features/**' \
  ':(exclude)test-vectors/**' ':(exclude)docs/**' ':(exclude)**/*.lock' ':(exclude)package-lock.json' \
  | awk '{a+=$1; d+=$2} END {print a+d+0}')
echo "Lignes modifiées (hors tests, fixtures, docs) : $n"
if   [ "$n" -gt 800 ]; then echo "::error::PR trop grosse ($n > 800) : à découper"; exit 1
elif [ "$n" -gt 400 ]; then echo "::warning::PR volumineuse ($n > 400) : envisager un découpage"; fi
