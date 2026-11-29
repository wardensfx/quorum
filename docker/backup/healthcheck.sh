#!/bin/sh
# SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
# SPDX-License-Identifier: AGPL-3.0-or-later

# Sain si la dernière sauvegarde réussie date de moins de deux intervalles.
set -eu
: "${QUORUM_BACKUP_INTERVALLE:=86400}"
derniere="$(cat /backups/.derniere-sauvegarde 2>/dev/null || echo 0)"
[ $(( $(date -u +%s) - derniere )) -le $(( 2 * QUORUM_BACKUP_INTERVALLE )) ]
