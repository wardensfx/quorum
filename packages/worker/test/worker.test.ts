// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { battementRecent, demarrerWorker } from '../src/index.ts';

describe('worker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T12:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('écrit un battement au démarrage puis à chaque intervalle, et s’arrête', () => {
    const ecrits: string[] = [];
    const arreter = demarrerWorker({
      fichierBattement: '/tmp/battement',
      intervalleMs: 1000,
      ecrire: (chemin, contenu) => ecrits.push(`${chemin}=${contenu}`),
    });
    expect(ecrits).toEqual(['/tmp/battement=2026-11-29T12:00:00.000Z']);

    vi.advanceTimersByTime(2000);
    expect(ecrits).toHaveLength(3);
    expect(ecrits[2]).toBe('/tmp/battement=2026-11-29T12:00:02.000Z');

    arreter();
    vi.advanceTimersByTime(5000);
    expect(ecrits).toHaveLength(3);
  });

  test('par défaut, le battement est écrit dans le fichier', () => {
    const fichier = join(mkdtempSync(join(tmpdir(), 'worker-')), 'battement');
    const arreter = demarrerWorker({ fichierBattement: fichier, intervalleMs: 1000 });
    arreter();
    expect(readFileSync(fichier, 'utf8')).toBe('2026-11-29T12:00:00.000Z');
  });

  test('un battement récent est sain, un battement ancien ou illisible ne l’est pas', () => {
    const maintenant = new Date('2026-11-29T12:00:30.000Z');
    expect(battementRecent('2026-11-29T12:00:10.000Z', maintenant, 30_000)).toBe(true);
    expect(battementRecent('2026-11-29T11:59:00.000Z', maintenant, 30_000)).toBe(false);
    expect(battementRecent('pas une date', maintenant, 30_000)).toBe(false);
    expect(battementRecent('2026-11-29T12:05:00.000Z', maintenant, 30_000)).toBe(false);
  });
});
