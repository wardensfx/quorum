// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Adaptateur : lit les clés maîtres dans les secrets Docker au démarrage, avant l'ouverture du port.
import { readFileSync } from 'node:fs';
import { chargerCles, ErreurChargementCles, type ClesMaitres, type SourcesCles } from '@quorum/crypto';

export interface OptionsDemarrage {
  sources?: SourcesCles;
  journal?: (message: string) => void;
  quitter?: (code: number) => never;
}

let chargees: ClesMaitres | undefined;

/** Sources réelles : fichiers montés par Docker et environnement du processus. */
export function sourcesDocker(): SourcesCles {
  return { lireFichier: (chemin) => readFileSync(chemin, 'utf8'), env: process.env };
}

/** Charge les clés ; si c'est impossible, explique pourquoi et arrête le processus. */
export function initialiserCles({
  sources = sourcesDocker(),
  journal = console.error,
  quitter = process.exit,
}: OptionsDemarrage = {}): void {
  try {
    chargees = chargerCles(sources);
  } catch (e) {
    if (!(e instanceof ErreurChargementCles)) throw e;
    journal(`Quorum ne peut pas démarrer : ${e.message}`);
    quitter(1);
  }
}

/** Clés chargées au démarrage. */
export function cles(): ClesMaitres {
  if (chargees === undefined) throw new Error('clés non chargées : initialiserCles() doit être appelée au démarrage');
  return chargees;
}
