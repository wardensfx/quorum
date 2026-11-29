// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Point d'entrée du conteneur worker.
import { demarrerWorker } from '../src/index.ts';

const fichierBattement = process.env['QUORUM_WORKER_BATTEMENT'] ?? '/tmp/quorum-worker-battement';
const arreter = demarrerWorker({ fichierBattement, intervalleMs: 10_000 });
console.log('worker démarré');

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    arreter();
    console.log('worker arrêté');
    process.exit(0);
  });
}
