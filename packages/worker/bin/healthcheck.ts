// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Healthcheck Docker du worker : sain si le battement a moins de 30 secondes.
import { readFileSync } from 'node:fs';
import { battementRecent } from '../src/index.ts';

const fichierBattement = process.env['QUORUM_WORKER_BATTEMENT'] ?? '/tmp/quorum-worker-battement';
let contenu = '';
try {
  contenu = readFileSync(fichierBattement, 'utf8');
} catch {
  // fichier absent : pas encore démarré ou bloqué
}
process.exit(battementRecent(contenu, new Date(), 30_000) ? 0 : 1);
