// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Index aveugle de l'e-mail (ADR-0004) : recherche exacte sans stocker l'adresse en clair.
// L'index vit hors du journal en ajout seul et est supprimé à l'effacement du membre.

import { createHmac, hkdfSync } from 'node:crypto';

const TAILLE_KEK = 32;
const TAILLE_CLE = 32;
const CONTEXTE = 'quorum/index-aveugle';

/** Clé d'index aveugle d'une organisation, dérivée de la KEK. */
export interface CleIndex {
  readonly version: number;
  readonly organisation: string;
  readonly octets: Uint8Array;
}

/** Index aveugle d'une adresse, à stocker avec sa version de clé. */
export interface IndexAveugle {
  readonly version: number;
  readonly valeur: string;
}

/**
 * Forme canonique d'une adresse : NFC, sans espaces de bord, en minuscules.
 * Aucune règle propre à un fournisseur (points Gmail, `+suffixe`) : deux personnes ne doivent
 * jamais partager un index.
 */
export function normaliserEmail(email: string): string {
  const forme = email.normalize('NFC').trim().toLowerCase();
  if (forme === '') {
    throw new Error('adresse e-mail vide');
  }
  return forme;
}

/**
 * Dérive la clé d'index d'une organisation : HKDF-SHA-256(KEK, sel vide,
 * info = `quorum/index-aveugle/v<version>/<organisation>`), 32 octets.
 */
export function deriverCleIndex(kek: Uint8Array, organisation: string, version = 1): CleIndex {
  if (kek.length !== TAILLE_KEK) {
    throw new Error(`une KEK de ${TAILLE_KEK} octets est attendue`);
  }
  if (organisation === '') {
    throw new Error("l'organisation est obligatoire");
  }
  if (!Number.isInteger(version) || version < 1) {
    throw new Error('la version de clé doit être un entier strictement positif');
  }
  const info = `${CONTEXTE}/v${version}/${organisation}`;
  const octets = new Uint8Array(hkdfSync('sha256', kek, new Uint8Array(0), info, TAILLE_CLE));
  return Object.freeze({ version, organisation, octets });
}

/** Index aveugle d'une adresse : HMAC-SHA-256(clé d'index, adresse normalisée), en hexadécimal. */
export function indexAveugle(cle: CleIndex, email: string): IndexAveugle {
  const valeur = createHmac('sha256', cle.octets).update(normaliserEmail(email)).digest('hex');
  return { version: cle.version, valeur };
}
