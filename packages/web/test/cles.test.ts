// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { SourcesCles } from '@quorum/crypto';

const KEK = 'a'.repeat(64);

async function module() {
  vi.resetModules();
  return import('../src/lib/server/cles.ts');
}

function quitterQuiLeve(codes: number[]): (code: number) => never {
  return (code) => {
    codes.push(code);
    throw new Error('arrêt du processus');
  };
}

describe('chargement des clés au démarrage du serveur web', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('charge la KEK depuis le dossier des secrets et la rend disponible', async () => {
    const dossier = mkdtempSync(join(tmpdir(), 'secrets-'));
    writeFileSync(join(dossier, 'quorum_kek'), `${KEK}\n`);
    const { initialiserCles, cles, sourcesDocker } = await module();
    initialiserCles({ sources: { ...sourcesDocker(), env: {}, dossier } });
    expect(cles().kek.octets()).toHaveLength(32);
  });

  test('les sources réelles lisent les fichiers et l’environnement du processus', async () => {
    const { sourcesDocker } = await module();
    const dossier = mkdtempSync(join(tmpdir(), 'secrets-'));
    writeFileSync(join(dossier, 'f'), 'contenu');
    const sources = sourcesDocker();
    expect(sources.lireFichier(join(dossier, 'f'))).toBe('contenu');
    expect(sources.env).toBe(process.env);
  });

  test('REQ-SEC-005/AC2 : une clé en variable d’environnement arrête le serveur, sans afficher la clé', async () => {
    const { initialiserCles, cles } = await module();
    const journal: string[] = [];
    const codes: number[] = [];
    const sources: SourcesCles = { lireFichier: () => KEK, env: { QUORUM_KEK: KEK } };
    expect(() => initialiserCles({ sources, journal: (m) => journal.push(m), quitter: quitterQuiLeve(codes) })).toThrow(
      'arrêt du processus',
    );
    expect(codes).toEqual([1]);
    expect(journal).toHaveLength(1);
    expect(journal[0]).toMatch(/^Quorum ne peut pas démarrer : .*QUORUM_KEK/);
    expect(journal[0]).not.toContain(KEK);
    expect(() => cles()).toThrow('clés non chargées');
  });

  test('par défaut, l’échec est écrit sur la sortie d’erreur et le processus quitte avec le code 1', async () => {
    const { initialiserCles } = await module();
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const sortie = vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('arrêt du processus');
    }) as typeof process.exit);
    const sources: SourcesCles = { lireFichier: () => '', env: {} };
    expect(() => initialiserCles({ sources })).toThrow('arrêt du processus');
    expect(erreur).toHaveBeenCalledWith(expect.stringContaining('secret vide'));
    expect(sortie).toHaveBeenCalledWith(1);
  });

  test('une erreur inattendue n’est pas maquillée en refus de démarrer', async () => {
    const { initialiserCles } = await module();
    const sources: SourcesCles = {
      lireFichier: () => KEK,
      get env(): SourcesCles['env'] {
        throw new TypeError('inattendu');
      },
    };
    expect(() => initialiserCles({ sources, journal: () => undefined, quitter: quitterQuiLeve([]) })).toThrow(TypeError);
  });

  test('le hook init du serveur charge les clés', async () => {
    vi.resetModules();
    const initialiserCles = vi.fn();
    vi.doMock('../src/lib/server/cles.ts', () => ({ initialiserCles }));
    const { init } = await import('../src/hooks.server.ts');
    await init();
    expect(initialiserCles).toHaveBeenCalledOnce();
    vi.doUnmock('../src/lib/server/cles.ts');
  });
});
