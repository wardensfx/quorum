// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, describe, expect, test, vi } from 'vitest';
import type { SourcesCles } from '@quorum/crypto';
import { chargerClesOuQuitter } from '../src/index.ts';

const KEK = '0123456789abcdef'.repeat(4);

function quitterQuiLeve(codes: number[]): (code: number) => never {
  return (code) => {
    codes.push(code);
    throw new Error('arrêt du processus');
  };
}

describe('chargement des clés au démarrage du worker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renvoie les clés lues dans /run/secrets', () => {
    const lus: string[] = [];
    const sources: SourcesCles = { env: {}, lireFichier: (c) => (lus.push(c), KEK) };
    expect(chargerClesOuQuitter({ sources }).kek.octets()).toHaveLength(32);
    expect(lus).toEqual(['/run/secrets/quorum_kek']);
  });

  test('REQ-SEC-005/AC2 : une clé en variable d’environnement arrête le worker, sans afficher la clé', () => {
    const journal: string[] = [];
    const codes: number[] = [];
    const sources: SourcesCles = { lireFichier: () => KEK, env: { QUORUM_KEK: KEK } };
    expect(() =>
      chargerClesOuQuitter({ sources, journal: (m) => journal.push(m), quitter: quitterQuiLeve(codes) }),
    ).toThrow('arrêt du processus');
    expect(codes).toEqual([1]);
    expect(journal[0]).toMatch(/^le worker ne peut pas démarrer : .*QUORUM_KEK/);
    expect(journal[0]).not.toContain(KEK);
  });

  test('par défaut, lit le vrai dossier des secrets, écrit sur la sortie d’erreur et quitte avec le code 1', () => {
    vi.stubEnv('QUORUM_KEK', undefined);
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const sortie = vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('arrêt du processus');
    }) as typeof process.exit);
    // Aucun secret n'est monté sur un poste de développement ni en CI unitaire.
    expect(() => chargerClesOuQuitter()).toThrow('arrêt du processus');
    expect(erreur).toHaveBeenCalledWith(expect.stringContaining('le worker ne peut pas démarrer'));
    expect(sortie).toHaveBeenCalledWith(1);
    vi.unstubAllEnvs();
  });

  test('une erreur inattendue n’est pas maquillée en refus de démarrer', () => {
    const codes: number[] = [];
    const sources: SourcesCles = {
      lireFichier: () => KEK,
      get env(): SourcesCles['env'] {
        throw new TypeError('inattendu');
      },
    };
    expect(() => chargerClesOuQuitter({ sources, journal: () => undefined, quitter: quitterQuiLeve(codes) })).toThrow(
      TypeError,
    );
    expect(codes).toEqual([]);
  });
});
