// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { writeFileSync } from 'node:fs';

export interface OptionsWorker {
  /** Fichier réécrit à chaque battement ; le healthcheck Docker vérifie son âge. */
  fichierBattement: string;
  intervalleMs: number;
  ecrire?: (chemin: string, contenu: string) => void;
}

/** Démarre la boucle du worker et renvoie la fonction d'arrêt. Les tâches de fond s'y grefferont. */
export function demarrerWorker({ fichierBattement, intervalleMs, ecrire = writeFileSync }: OptionsWorker): () => void {
  const battre = (): void => ecrire(fichierBattement, new Date().toISOString());
  battre();
  const minuterie = setInterval(battre, intervalleMs);
  return () => clearInterval(minuterie);
}

/** Vrai si le dernier battement date de moins de `maxMs` (et n'est pas dans le futur). */
export function battementRecent(contenu: string, maintenant: Date, maxMs: number): boolean {
  const instant = Date.parse(contenu.trim());
  if (Number.isNaN(instant)) return false;
  const age = maintenant.getTime() - instant;
  return age >= 0 && age <= maxMs;
}

export { chargerClesOuQuitter } from './cles.ts';
