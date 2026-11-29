#!/bin/sh
# SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
# SPDX-License-Identifier: AGPL-3.0-or-later

# Installation en une commande : génère les secrets absents, construit et démarre la pile,
# puis attend que tous les services soient sains.
set -eu
cd "$(dirname "$0")/.."

mkdir -p secrets
chmod 700 secrets
# quorum_kek : clé maître de chiffrement (32 octets en hexadécimal), à mettre sous séquestre (REQ-OPS-002).
for secret in postgres_password restic_password quorum_kek; do
  if [ ! -s "secrets/$secret" ]; then
    od -An -N32 -tx1 /dev/urandom | tr -d ' \n' > "secrets/$secret"
    # Lisible dans le conteneur par l'utilisateur non root du service (montage en lecture seule) ;
    # le dossier secrets/ (0700) le protège des autres comptes de l'hôte.
    chmod 644 "secrets/$secret"
    echo "secret généré : secrets/$secret"
  fi
done

docker compose up --detach --build --wait
echo "Quorum est démarré : https://${QUORUM_DOMAINE:-localhost}"
