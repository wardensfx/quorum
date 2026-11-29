// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomBytes } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { chiffrer, dechiffrer, ErreurDechiffrement, type ContexteChiffrement } from '../src/index.ts';

const cle = new Uint8Array(randomBytes(32));
const autreCle = new Uint8Array(randomBytes(32));
const clair = new TextEncoder().encode('Alice Martin, procuration à Bob');

const contexte: ContexteChiffrement = {
  cle,
  version: 3,
  table: 'membre',
  colonne: 'nom_complet',
  rowId: '0b8f7a3e-5c1d-4e2f-9a6b-7c8d9e0f1a2b',
};

const MESSAGE = 'déchiffrement impossible';
const EN_TETE = 1 + 4 + 12;
const TAG = 16;
const DEBUT_NONCE_TEST = 1 + 4;

function refuse(fn: () => unknown): void {
  let erreur: unknown;
  try {
    fn();
  } catch (e) {
    erreur = e;
  }
  expect(erreur).toBeInstanceOf(ErreurDechiffrement);
  expect((erreur as Error).message).toBe(MESSAGE);
  expect((erreur as Error).name).toBe('ErreurDechiffrement');
  expect((erreur as Error).cause).toBeUndefined();
}

describe('chiffrement de colonne : aller-retour et format', () => {
  test('REQ-RGPD-002/AC2 déchiffre dans le même contexte', () => {
    expect(dechiffrer(contexte, chiffrer(contexte, clair))).toEqual(clair);
  });

  test('un clair vide fait un aller-retour', () => {
    const vide = new Uint8Array(0);
    const chiffre = chiffrer(contexte, vide);
    expect(chiffre).toHaveLength(EN_TETE + TAG);
    expect(dechiffrer(contexte, chiffre)).toEqual(vide);
  });

  test('format : 0x01, version u32 gros-boutiste, nonce 12 octets, chiffré, tag 16 octets', () => {
    const chiffre = chiffrer({ ...contexte, version: 0x01020304 }, clair);
    expect(chiffre).toBeInstanceOf(Uint8Array);
    expect(chiffre).toHaveLength(EN_TETE + clair.length + TAG);
    expect(chiffre[0]).toBe(0x01);
    expect([...chiffre.subarray(1, 5)]).toEqual([0x01, 0x02, 0x03, 0x04]);
  });

  test('la sortie est un Uint8Array neuf, sans tampon partagé', () => {
    const chiffre = chiffrer(contexte, clair);
    expect(Buffer.isBuffer(chiffre)).toBe(false);
    expect(chiffre.buffer.byteLength).toBe(chiffre.byteLength);
    const dechiffre = dechiffrer(contexte, chiffre);
    expect(Buffer.isBuffer(dechiffre)).toBe(false);
  });

  test('le texte chiffré ne contient pas le clair', () => {
    const chiffre = chiffrer(contexte, clair);
    expect(Buffer.from(chiffre).includes(Buffer.from(clair))).toBe(false);
  });

  test('accepte les versions extrêmes 0 et 2³² − 1', () => {
    for (const version of [0, 0xffffffff]) {
      const ctx = { ...contexte, version };
      expect(dechiffrer(ctx, chiffrer(ctx, clair))).toEqual(clair);
    }
  });

  test('accepte les identifiants limites', () => {
    const ctx = { ...contexte, table: '_', colonne: 'a_1z9' };
    expect(dechiffrer(ctx, chiffrer(ctx, clair))).toEqual(clair);
  });
});

describe('REQ-RGPD-002/AC2 un texte chiffré déplacé est rejeté', () => {
  const chiffre = chiffrer(contexte, clair);

  test('REQ-RGPD-002/AC2 rejeté vers une autre ligne', () => {
    refuse(() => dechiffrer({ ...contexte, rowId: '0b8f7a3e-5c1d-4e2f-9a6b-7c8d9e0f1a2c' }, chiffre));
  });

  test('REQ-RGPD-002/AC2 rejeté vers une autre colonne', () => {
    refuse(() => dechiffrer({ ...contexte, colonne: 'adresse' }, chiffre));
  });

  test('rejeté vers une autre table', () => {
    refuse(() => dechiffrer({ ...contexte, table: 'procuration' }, chiffre));
  });

  test('rejeté vers une autre version de clé (même clé)', () => {
    refuse(() => dechiffrer({ ...contexte, version: 4 }, chiffre));
  });

  test('rejeté si la version de l’en-tête est réécrite pour suivre le contexte', () => {
    const reecrit = Uint8Array.from(chiffre);
    new DataView(reecrit.buffer).setUint32(1, 4);
    refuse(() => dechiffrer({ ...contexte, version: 4 }, reecrit));
  });

  test('rejeté avec une autre clé', () => {
    refuse(() => dechiffrer({ ...contexte, cle: autreCle }, chiffre));
  });

  test('le séparateur rend le contexte injectif : table|colonne ne glisse pas', () => {
    const a = { ...contexte, table: 'ab', colonne: 'c' };
    const b = { ...contexte, table: 'a', colonne: 'bc' };
    refuse(() => dechiffrer(b, chiffrer(a, clair)));
  });

  test('rejeté après modification de n’importe quel octet', () => {
    for (let i = 0; i < chiffre.length; i++) {
      const altere = Uint8Array.from(chiffre);
      altere[i] = (altere[i] ?? 0) ^ 0x01;
      refuse(() => dechiffrer(contexte, altere));
    }
  });

  test('rejeté si tronqué ou allongé', () => {
    refuse(() => dechiffrer(contexte, chiffre.subarray(0, chiffre.length - 1)));
    refuse(() => dechiffrer(contexte, new Uint8Array([...chiffre, 0])));
    refuse(() => dechiffrer(contexte, chiffre.subarray(0, EN_TETE + TAG - 1)));
    refuse(() => dechiffrer(contexte, new Uint8Array(0)));
    refuse(() => dechiffrer(contexte, new Uint8Array([0x01])));
    refuse(() => dechiffrer(contexte, chiffre.subarray(0, DEBUT_NONCE_TEST)));
  });

  test('rejeté pour une version de format inconnue, même authentique par ailleurs', () => {
    for (const octet of [0x00, 0x02, 0xff]) {
      const altere = Uint8Array.from(chiffre);
      altere[0] = octet;
      refuse(() => dechiffrer(contexte, altere));
    }
  });

  test('un en-tête seul de longueur minimale est refusé proprement', () => {
    const minimal = new Uint8Array(EN_TETE + TAG);
    minimal[0] = 0x01;
    new DataView(minimal.buffer).setUint32(1, contexte.version);
    refuse(() => dechiffrer(contexte, minimal));
  });
});

describe('nonce aléatoire de 96 bits', () => {
  test('propriété : 10 000 chiffrements donnent 10 000 nonces distincts', () => {
    const nonces = new Set<string>();
    for (let i = 0; i < 10_000; i++) {
      nonces.add(Buffer.from(chiffrer(contexte, clair).subarray(DEBUT_NONCE_TEST, EN_TETE)).toString('hex'));
    }
    expect(nonces.size).toBe(10_000);
  });

  test('deux chiffrements du même clair diffèrent', () => {
    expect(chiffrer(contexte, clair)).not.toEqual(chiffrer(contexte, clair));
  });
});

describe('contexte invalide : erreur de programmation, avant tout calcul', () => {
  const cas: [string, Partial<ContexteChiffrement>][] = [
    ['clé de 31 octets', { cle: new Uint8Array(31) }],
    ['clé de 33 octets', { cle: new Uint8Array(33) }],
    ['version négative', { version: -1 }],
    ['version ≥ 2³²', { version: 0x100000000 }],
    ['version non entière', { version: 1.5 }],
    ['version NaN', { version: Number.NaN }],
    ['table vide', { table: '' }],
    ['table avec majuscule', { table: 'Membre' }],
    ['table commençant par un chiffre', { table: '1membre' }],
    ['table avec séparateur', { table: 'membre|nom' }],
    ['table avec tiret', { table: 'membre-x' }],
    ['table avec suffixe interdit', { table: 'membre\n' }],
    ['table avec préfixe interdit', { table: ' membre' }],
    ['colonne vide', { colonne: '' }],
    ['colonne avec séparateur', { colonne: 'nom|x' }],
    ['colonne avec majuscule', { colonne: 'Nom' }],
    ['colonne commençant par un chiffre', { colonne: '9nom' }],
    ['ligne non UUID', { rowId: '42' }],
    ['ligne UUID en majuscules', { rowId: '0B8F7A3E-5C1D-4E2F-9A6B-7C8D9E0F1A2B' }],
    ['ligne UUID sans tirets', { rowId: '0b8f7a3e5c1d4e2f9a6b7c8d9e0f1a2b' }],
    ['ligne UUID avec préfixe', { rowId: 'x0b8f7a3e-5c1d-4e2f-9a6b-7c8d9e0f1a2b' }],
    ['ligne UUID avec suffixe', { rowId: '0b8f7a3e-5c1d-4e2f-9a6b-7c8d9e0f1a2bx' }],
    ['ligne UUID avec séparateur', { rowId: '0b8f7a3e-5c1d-4e2f-9a6b-7c8d9e0f1a2|' }],
  ];

  test.each(cas)('chiffrer refuse : %s', (_, modif) => {
    expect(() => chiffrer({ ...contexte, ...modif }, clair)).toThrow(TypeError);
    expect(() => chiffrer({ ...contexte, ...modif }, clair)).toThrow('contexte de chiffrement invalide');
  });

  test.each(cas)('déchiffrer refuse : %s', (_, modif) => {
    const chiffre = chiffrer(contexte, clair);
    expect(() => dechiffrer({ ...contexte, ...modif }, chiffre)).toThrow(TypeError);
    expect(() => dechiffrer({ ...contexte, ...modif }, chiffre)).toThrow('contexte de chiffrement invalide');
  });

  test("le message d'erreur ne révèle aucune valeur du contexte", () => {
    try {
      chiffrer({ ...contexte, table: 'secret_table|' }, clair);
    } catch (e) {
      expect(String(e)).not.toContain('secret_table');
      return;
    }
    throw new Error('aucune erreur levée');
  });
});
