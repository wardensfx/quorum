// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { deriverCleIndex, indexAveugle, normaliserEmail } from '../src/index.ts';

// KEK de test, jamais utilisée hors des tests.
const KEK = Uint8Array.from({ length: 32 }, (_, i) => i);
const AUTRE_KEK = Uint8Array.from({ length: 32 }, (_, i) => 255 - i);
const EMAIL = 'camille.dupont@exemple.fr';

describe('normaliserEmail', () => {
  test('passe en minuscules et retire les espaces de bord', () => {
    expect(normaliserEmail('  Camille.Dupont@Exemple.FR \t\n')).toBe(EMAIL);
  });

  test('applique la forme NFC', () => {
    const decompose = 'hélène@exemple.fr';
    expect(normaliserEmail(decompose)).toBe('hélène@exemple.fr');
  });

  test("ne fusionne pas deux adresses qu'un fournisseur pourrait confondre", () => {
    expect(normaliserEmail('camille.dupont@gmail.com')).not.toBe(normaliserEmail('camilledupont@gmail.com'));
    expect(normaliserEmail('camille+ag@exemple.fr')).toBe('camille+ag@exemple.fr');
  });

  test('refuse une adresse vide une fois normalisée', () => {
    expect(() => normaliserEmail('   ')).toThrow(/adresse e-mail vide/);
    expect(() => normaliserEmail('')).toThrow(/adresse e-mail vide/);
  });
});

describe('deriverCleIndex', () => {
  test('dérive par HKDF-SHA-256 une clé de 32 octets (vecteur de référence)', () => {
    const cle = deriverCleIndex(KEK, 'org-exemple');
    expect(cle.version).toBe(1);
    expect(cle.organisation).toBe('org-exemple');
    expect(Buffer.from(cle.octets).toString('hex')).toBe(
      'd778ae9231c8c39fd1eb5fdac30c57aefcabd2735e53f6a6126e6067e9d5b6f9',
    );
  });

  test('la clé dérivée est distincte de la KEK', () => {
    const cle = deriverCleIndex(KEK, 'org-exemple');
    expect(Buffer.from(cle.octets).equals(Buffer.from(KEK))).toBe(false);
  });

  test("donne une clé par organisation et par version", () => {
    const a = deriverCleIndex(KEK, 'org-a');
    const b = deriverCleIndex(KEK, 'org-b');
    const a2 = deriverCleIndex(KEK, 'org-a', 2);
    expect(a2.version).toBe(2);
    expect(Buffer.from(a.octets).equals(Buffer.from(b.octets))).toBe(false);
    expect(Buffer.from(a.octets).equals(Buffer.from(a2.octets))).toBe(false);
  });

  test('dépend de la KEK', () => {
    const a = deriverCleIndex(KEK, 'org-a');
    const b = deriverCleIndex(AUTRE_KEK, 'org-a');
    expect(Buffer.from(a.octets).equals(Buffer.from(b.octets))).toBe(false);
  });

  test("ne garde pas de référence modifiable vers la KEK", () => {
    const kek = Uint8Array.from(KEK);
    const cle = deriverCleIndex(kek, 'org-a');
    const avant = Buffer.from(cle.octets).toString('hex');
    kek.fill(0);
    expect(Buffer.from(cle.octets).toString('hex')).toBe(avant);
  });

  test('refuse une KEK qui ne fait pas 32 octets', () => {
    expect(() => deriverCleIndex(new Uint8Array(31), 'org-a')).toThrow(/KEK de 32 octets/);
    expect(() => deriverCleIndex(new Uint8Array(33), 'org-a')).toThrow(/KEK de 32 octets/);
  });

  test('refuse une organisation vide', () => {
    expect(() => deriverCleIndex(KEK, '')).toThrow(/organisation/);
  });

  test("refuse une version qui n'est pas un entier strictement positif", () => {
    for (const version of [0, -1, 1.5, Number.NaN]) {
      expect(() => deriverCleIndex(KEK, 'org-a', version)).toThrow(/version/);
    }
  });
});

describe('indexAveugle', () => {
  const cle = deriverCleIndex(KEK, 'org-exemple');

  test("calcule HMAC-SHA-256 de l'adresse normalisée (vecteur de référence)", () => {
    expect(indexAveugle(cle, EMAIL)).toEqual({
      version: 1,
      valeur: 'e70cb22806999e20f20474d91de91439bcfe403dc0f4cfacfc86b16f737403b1',
    });
  });

  test("encode l'adresse en UTF-8 (vecteur de référence non ASCII)", () => {
    expect(indexAveugle(cle, 'hélène@exemple.fr').valeur).toBe(
      'd8f6eb85e9304643dee1cdf0ebc6ab775980f8df94ba050cbf153f517f734944',
    );
  });

  test('est déterministe', () => {
    expect(indexAveugle(cle, EMAIL)).toEqual(indexAveugle(cle, EMAIL));
  });

  test('ignore la casse, les espaces de bord et la forme Unicode', () => {
    expect(indexAveugle(cle, '  CAMILLE.Dupont@exemple.FR ')).toEqual(indexAveugle(cle, EMAIL));
    expect(indexAveugle(cle, 'hélène@exemple.fr')).toEqual(
      indexAveugle(cle, 'hélène@exemple.fr'),
    );
  });

  test("ne contient pas l'adresse en clair", () => {
    expect(indexAveugle(cle, EMAIL).valeur).not.toContain('camille');
  });

  test('distingue deux adresses', () => {
    expect(indexAveugle(cle, EMAIL).valeur).not.toBe(indexAveugle(cle, 'claude.martin@exemple.fr').valeur);
  });

  test("diffère d'une organisation à l'autre", () => {
    const autre = deriverCleIndex(KEK, 'org-autre');
    expect(indexAveugle(autre, EMAIL).valeur).not.toBe(indexAveugle(cle, EMAIL).valeur);
  });

  test('diffère entre versions de clé et porte sa version', () => {
    const v2 = deriverCleIndex(KEK, 'org-exemple', 2);
    const index = indexAveugle(v2, EMAIL);
    expect(index.version).toBe(2);
    expect(index.valeur).not.toBe(indexAveugle(cle, EMAIL).valeur);
  });

  test('refuse une adresse vide', () => {
    expect(() => indexAveugle(cle, ' ')).toThrow(/adresse e-mail vide/);
  });
});
