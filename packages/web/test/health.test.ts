// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { etatSante } from '../src/lib/server/sante.ts';
import { GET } from '../src/routes/health/+server.ts';

describe('point de santé', () => {
  test("l'état de santé nomme le service et dit ok", () => {
    expect(etatSante()).toEqual({ status: 'ok', service: 'quorum-web' });
  });

  test('GET /health répond 200 en JSON, sans cache', async () => {
    const reponse = await GET({} as Parameters<typeof GET>[0]);
    expect(reponse.status).toBe(200);
    expect(reponse.headers.get('content-type')).toMatch(/application\/json/);
    expect(reponse.headers.get('cache-control')).toBe('no-store');
    expect(await reponse.json()).toEqual({ status: 'ok', service: 'quorum-web' });
  });
});
