// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { chiffrerGcm, dechiffrerGcm } from '../src/gcm.ts';

interface Vecteur {
  compte: number;
  cle: string;
  nonce: string;
  clair: string | null;
  aad: string;
  chiffre: string;
  tag: string;
  echec: boolean;
  longueurs: { clair: number; aad: number };
}

const vecteurs = JSON.parse(
  readFileSync(new URL('./fixtures/nist-aes-256-gcm.json', import.meta.url), 'utf8'),
) as { chiffrement: Vecteur[]; dechiffrement: Vecteur[] };

const hex = (s: string): Uint8Array => new Uint8Array(Buffer.from(s, 'hex'));
const versHex = (o: Uint8Array): string => Buffer.from(o).toString('hex');
const nom = (v: Vecteur): string =>
  `compte ${v.compte}, clair ${v.longueurs.clair} bits, AAD ${v.longueurs.aad} bits`;

describe('AES-256-GCM, vecteurs NIST CAVP (nonce 96 bits, tag 128 bits)', () => {
  test('la fixture couvre chiffrement, déchiffrement valide et cas FAIL', () => {
    expect(vecteurs.chiffrement).toHaveLength(25);
    expect(vecteurs.dechiffrement.filter((v) => v.echec)).toHaveLength(25);
    expect(vecteurs.dechiffrement.filter((v) => !v.echec)).toHaveLength(25);
  });

  test.each(vecteurs.chiffrement.map((v) => [nom(v), v] as const))('chiffrement, %s', (_, v) => {
    const { chiffre, tag } = chiffrerGcm(hex(v.cle), hex(v.nonce), hex(v.aad), hex(v.clair ?? ''));
    expect(versHex(chiffre)).toBe(v.chiffre);
    expect(versHex(tag)).toBe(v.tag);
  });

  test.each(vecteurs.dechiffrement.filter((v) => !v.echec).map((v) => [nom(v), v] as const))(
    'déchiffrement valide, %s',
    (_, v) => {
      const clair = dechiffrerGcm(hex(v.cle), hex(v.nonce), hex(v.aad), hex(v.chiffre), hex(v.tag));
      expect(versHex(clair)).toBe(v.clair);
    },
  );

  test.each(vecteurs.dechiffrement.filter((v) => v.echec).map((v) => [nom(v), v] as const))(
    'déchiffrement refusé (FAIL), %s',
    (_, v) => {
      expect(() => dechiffrerGcm(hex(v.cle), hex(v.nonce), hex(v.aad), hex(v.chiffre), hex(v.tag))).toThrow();
    },
  );

  test('les sorties sont des Uint8Array neufs, sans tampon partagé', () => {
    const v = vecteurs.chiffrement.find((x) => x.longueurs.clair > 0);
    if (!v) throw new Error('fixture sans clair non vide');
    const { chiffre, tag } = chiffrerGcm(hex(v.cle), hex(v.nonce), hex(v.aad), hex(v.clair ?? ''));
    expect(Buffer.isBuffer(chiffre)).toBe(false);
    expect(Buffer.isBuffer(tag)).toBe(false);
    expect(chiffre.byteOffset).toBe(0);
    expect(chiffre.buffer.byteLength).toBe(chiffre.byteLength);
    expect(tag.buffer.byteLength).toBe(16);
    const clair = dechiffrerGcm(hex(v.cle), hex(v.nonce), hex(v.aad), chiffre, tag);
    expect(Buffer.isBuffer(clair)).toBe(false);
    expect(clair.buffer.byteLength).toBe(clair.byteLength);
  });

  test('un tag tronqué est refusé, même si son préfixe est correct', () => {
    const v = vecteurs.chiffrement[0];
    if (!v) throw new Error('fixture vide');
    expect(() => dechiffrerGcm(hex(v.cle), hex(v.nonce), hex(v.aad), hex(v.chiffre), hex(v.tag).subarray(0, 12))).toThrow();
  });
});
