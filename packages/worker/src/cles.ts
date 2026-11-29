// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Adaptateur : lit les clés maîtres dans les secrets Docker avant de lancer la boucle du worker.
import { readFileSync } from 'node:fs';
import { chargerCles, ErreurChargementCles, type ClesMaitres, type SourcesCles } from '@quorum/crypto';

export interface OptionsDemarrage {
  sources?: SourcesCles;
  journal?: (message: string) => void;
  quitter?: (code: number) => never;
}

/** Charge les clés ; si c'est impossible, explique pourquoi et arrête le processus. */
export function chargerClesOuQuitter({
  sources = { lireFichier: (chemin) => readFileSync(chemin, 'utf8'), env: process.env },
  journal = console.error,
  quitter = process.exit,
}: OptionsDemarrage = {}): ClesMaitres {
  try {
    return chargerCles(sources);
  } catch (e) {
    if (!(e instanceof ErreurChargementCles)) throw e;
    journal(`le worker ne peut pas démarrer : ${e.message}`);
    return quitter(1);
  }
}
