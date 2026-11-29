#!/bin/sh
# SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
# SPDX-License-Identifier: AGPL-3.0-or-later

# Sauvegarde périodique de PostgreSQL dans un dépôt restic chiffré.
# Les mots de passe sont lus dans les secrets Docker, jamais dans l'environnement.
# Hors périmètre ici : externalisation et restauration testée (REQ-OPS-002).
set -eu

: "${RESTIC_REPOSITORY:=/backups/restic}"
: "${RESTIC_PASSWORD_FILE:=/run/secrets/restic_password}"
: "${QUORUM_BACKUP_INTERVALLE:=86400}"
export RESTIC_REPOSITORY RESTIC_PASSWORD_FILE
export PGHOST="${PGHOST:-postgres}" PGUSER="${PGUSER:-quorum}" PGDATABASE="${PGDATABASE:-quorum}"
MARQUEUR=/backups/.derniere-sauvegarde

# libpq lit le mot de passe dans un fichier .pgpass (droits 0600) construit depuis le secret.
PGPASSFILE="$(mktemp)"
export PGPASSFILE
printf '%s:5432:%s:%s:%s\n' "$PGHOST" "$PGDATABASE" "$PGUSER" "$(cat /run/secrets/postgres_password)" > "$PGPASSFILE"
chmod 0600 "$PGPASSFILE"

restic cat config > /dev/null 2>&1 || restic init

while :; do
  until pg_isready -q; do sleep 2; done
  pg_dump --format=custom | restic backup --stdin --stdin-filename "$PGDATABASE.dump" --tag quorum --quiet
  restic forget --tag quorum --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune --quiet
  date -u +%s > "$MARQUEUR"
  echo "sauvegarde faite : $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  sleep "$QUORUM_BACKUP_INTERVALLE"
done
