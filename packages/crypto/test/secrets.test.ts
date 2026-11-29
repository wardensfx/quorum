// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inspect } from 'node:util';
import { describe, expect, test } from 'vitest';
import { chargerCles, CleMaitre, ErreurChargementCles, type SourcesCles } from '../src/index.ts';

const KEK = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
const CHEMIN = '/run/secrets/quorum_kek';

function erreurFs(code: string): Error {
  return Object.assign(new Error(`${code}: open '${CHEMIN}'`), { code });
}

/** Sources de test : un système de fichiers en mémoire et un environnement vide. */
function sources(fichiers: Record<string, string | Error>, env: SourcesCles['env'] = {}): SourcesCles {
  return {
    env,
    lireFichier: (chemin) => {
      const contenu = fichiers[chemin];
      if (contenu === undefined) throw erreurFs('ENOENT');
      if (contenu instanceof Error) throw contenu;
      return contenu;
    },
  };
}

/** Exécute le chargement et renvoie l'erreur levée, qui doit être typée. */
function echec(s: SourcesCles): ErreurChargementCles {
  try {
    chargerCles(s);
  } catch (e) {
    expect(e).toBeInstanceOf(ErreurChargementCles);
    return e as ErreurChargementCles;
  }
  throw new Error('le chargement aurait dû échouer');
}

/** Aucun fragment hexadécimal de plus de 8 caractères, ni la clé, ni son début. */
function sansFuite(texte: string, contenu = KEK): void {
  expect(texte).not.toMatch(/[0-9a-fA-F]{9,}/);
  expect(texte).not.toContain(contenu.trim());
  expect(texte).not.toContain(contenu.slice(0, 9));
}

describe('chargement des clés maîtres depuis les secrets Docker', () => {
  test('charge la KEK depuis /run/secrets/quorum_kek (32 octets)', () => {
    const cles = chargerCles(sources({ [CHEMIN]: KEK }));
    expect(cles.kek).toBeInstanceOf(CleMaitre);
    expect(Buffer.from(cles.kek.octets()).toString('hex')).toBe(KEK);
  });

  test('tolère un saut de ligne final (LF ou CRLF) et les majuscules', () => {
    expect(Buffer.from(chargerCles(sources({ [CHEMIN]: `${KEK}\n` })).kek.octets()).toString('hex')).toBe(KEK);
    expect(Buffer.from(chargerCles(sources({ [CHEMIN]: `${KEK}\r\n` })).kek.octets()).toString('hex')).toBe(KEK);
    expect(Buffer.from(chargerCles(sources({ [CHEMIN]: KEK.toUpperCase() })).kek.octets()).toString('hex')).toBe(KEK);
  });

  test('lit les secrets dans un autre dossier si on le lui donne', () => {
    const cles = chargerCles({ ...sources({ '/tmp/s/quorum_kek': KEK }), dossier: '/tmp/s' });
    expect(cles.kek.octets()).toHaveLength(32);
  });

  test('accepte les variables QUORUM_* sans clé et les variables *_FILE', () => {
    const env = {
      QUORUM_DOMAINE: 'exemple.org',
      QUORUM_WORKER_BATTEMENT: '/tmp/b',
      QUORUM_KEK_FILE: CHEMIN,
      POSTGRES_PASSWORD_FILE: '/run/secrets/postgres_password',
      PATH: '/usr/bin',
      KEYBOARD_LAYOUT: 'fr',
    };
    expect(chargerCles(sources({ [CHEMIN]: KEK }, env)).kek.octets()).toHaveLength(32);
  });

  describe('REQ-SEC-005/AC2 : refus de démarrer si une clé est fournie par variable d’environnement', () => {
    test.each(['QUORUM_KEK', 'KEK', 'MASTER_KEY', 'ENCRYPTION_KEY', 'quorum_kek', 'Kek'])(
      'variable explicitement interdite : %s',
      (nom) => {
        const e = echec(sources({ [CHEMIN]: KEK }, { [nom]: KEK }));
        expect(e.code).toBe('variable-environnement');
        expect(e.message).toContain(nom);
        sansFuite(e.message);
      },
    );

    test.each(['QUORUM_INDEX_KEY', 'QUORUM_ANCRAGE_KEK', 'QUORUM_SECRET', 'quorum_api_secret', 'QUORUM_KEYS'])(
      'variable QUORUM_* qui porte une clé : %s',
      (nom) => {
        const e = echec(sources({ [CHEMIN]: KEK }, { [nom]: KEK }));
        expect(e.code).toBe('variable-environnement');
        expect(e.message).toContain(nom);
        sansFuite(e.message);
      },
    );

    test('refuse même une variable vide, et même si le fichier est absent', () => {
      const e = echec(sources({}, { QUORUM_KEK: '' }));
      expect(e.code).toBe('variable-environnement');
    });

    test('nomme toutes les variables fautives, jamais leurs valeurs', () => {
      const e = echec(sources({ [CHEMIN]: KEK }, { QUORUM_KEK: KEK, QUORUM_INDEX_KEY: 'ffeeddccbbaa99887766' }));
      expect(e.message).toContain('retirez QUORUM_KEK, QUORUM_INDEX_KEY.');
      expect(e.message).toContain('secrets Docker (/run/secrets)');
      expect(e.name).toBe('ErreurChargementCles');
      sansFuite(e.message);
      sansFuite(String(e.stack));
    });

    test('ignore une variable déclarée sans valeur (undefined)', () => {
      expect(chargerCles(sources({ [CHEMIN]: KEK }, { QUORUM_KEK: undefined })).kek.octets()).toHaveLength(32);
    });
  });

  describe('refus de démarrer si le fichier de secret est absent, illisible ou mal formé', () => {
    test('fichier absent', () => {
      const e = echec(sources({}));
      expect(e.code).toBe('fichier-absent');
      expect(e.message).toContain(CHEMIN);
      expect(e.message).toContain('install.sh');
    });

    test('fichier illisible (droits)', () => {
      const e = echec(sources({ [CHEMIN]: erreurFs('EACCES') }));
      expect(e.code).toBe('fichier-illisible');
      expect(e.message).toContain(CHEMIN);
      expect(e.message).toContain('EACCES');
    });

    test('fichier illisible sans code d’erreur système', () => {
      const e = echec(sources({ [CHEMIN]: new Error(KEK) }));
      expect(e.code).toBe('fichier-illisible');
      expect(e.message.startsWith(`secret illisible : ${CHEMIN}.`)).toBe(true);
      sansFuite(e.message);
      expect(e.cause).toBeUndefined();
    });

    test.each([null, undefined, 'chaîne'])('lecture qui lève une valeur qui n’est pas une erreur : %s', (valeur) => {
      const e = echec({
        env: {},
        lireFichier: () => {
          throw valeur;
        },
      });
      expect(e.code).toBe('fichier-illisible');
      expect(e.message.startsWith(`secret illisible : ${CHEMIN}.`)).toBe(true);
    });

    test.each([
      ['vide', '', 'fichier-vide'],
      ['seulement un saut de ligne', '\n', 'fichier-vide'],
      ['trop court', KEK.slice(0, 62), 'longueur'],
      ['trop long', `${KEK}00`, 'longueur'],
      ['espaces en trop', ` ${KEK}`, 'longueur'],
      ['deux sauts de ligne', `${KEK}\n\n`, 'longueur'],
      ['saut de ligne au milieu', `${KEK.slice(0, 32)}\n${KEK.slice(32)}`, 'longueur'],
      ['non hexadécimal à la fin', `${KEK.slice(0, 63)}g`, 'non-hexadecimal'],
      ['non hexadécimal au début', `g${KEK.slice(1)}`, 'non-hexadecimal'],
      ['non hexadécimal au milieu', `${KEK.slice(0, 30)}zz${KEK.slice(32)}`, 'non-hexadecimal'],
      ['base64 de même longueur', 'ABEiM0RVZneImaq7zN3u/wARIjNEVWZ3iJmqu8zd7v8AESIzRFVmd4iZqrvM3e7/', 'non-hexadecimal'],
    ])('fichier mal formé : %s', (_cas, contenu, code) => {
      const e = echec(sources({ [CHEMIN]: contenu }));
      expect(e.code).toBe(code);
      expect(e.message).toContain(CHEMIN);
      const reference = contenu.trim() || KEK;
      sansFuite(e.message, reference);
      sansFuite(String(e.stack), reference);
    });

    test('le message de longueur donne la longueur trouvée, pas le contenu', () => {
      const e = echec(sources({ [CHEMIN]: KEK.slice(0, 40) }));
      expect(e.message).toContain('40');
      expect(e.message).toContain('64');
    });
  });

  describe('la clé chargée ne se journalise pas', () => {
    test('toString, JSON et inspect masquent les octets', () => {
      const { kek } = chargerCles(sources({ [CHEMIN]: KEK }));
      for (const rendu of [String(kek), JSON.stringify({ kek }), inspect(kek), inspect({ kek }, { depth: 5 })]) {
        expect(rendu).toContain('masquée');
        sansFuite(rendu);
        expect(rendu).not.toMatch(/\b(0|17|34|51)\b.*\b(68|85)\b/);
      }
    });

    test('octets() renvoie une copie : modifier la copie ne touche pas la clé', () => {
      const { kek } = chargerCles(sources({ [CHEMIN]: KEK }));
      const copie = kek.octets();
      copie.fill(0);
      expect(Buffer.from(kek.octets()).toString('hex')).toBe(KEK);
    });

    test('une CleMaitre exige exactement 32 octets', () => {
      expect(() => new CleMaitre(new Uint8Array(31))).toThrow(new RangeError('une clé maître fait 32 octets'));
      expect(new CleMaitre(new Uint8Array(32)).octets()).toHaveLength(32);
    });
  });
});
