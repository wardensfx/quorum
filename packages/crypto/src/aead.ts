// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Chiffrement d'une valeur de colonne sensible (ADR-0004, REQ-RGPD-002).
//
// Format versionné : 0x01 ‖ version de clé (u32 gros-boutiste) ‖ nonce (12 octets) ‖ chiffré ‖ tag (16 octets).
// Données associées : UTF-8("table|colonne|row_id|key_version"). Les identifiants sont restreints à
// [a-z_][a-z0-9_]*, la ligne à un UUID canonique en minuscules et la version à un entier décimal :
// aucun champ ne peut contenir « | », le contexte est donc injectif sans échappement.
//
// Nonce : 96 bits aléatoires à chaque appel. Une même clé ne doit pas dépasser 2³² chiffrements
// (NIST SP 800-38D, § 8.3) : la rotation de clé intervient avant, suivie par un compteur (M1).
import { randomBytes } from 'node:crypto';
import { chiffrerGcm, dechiffrerGcm } from './gcm.ts';

export interface ContexteChiffrement {
  /** Clé de données (DEK) AES-256 : 32 octets. */
  readonly cle: Uint8Array;
  /** Version de la clé, entier de 0 à 2³² − 1, écrite dans l'en-tête. */
  readonly version: number;
  readonly table: string;
  readonly colonne: string;
  /** UUID canonique en minuscules de la ligne. */
  readonly rowId: string;
}

/** Seule erreur rendue par le déchiffrement : elle ne dit ni pourquoi, ni quelle valeur. */
export class ErreurDechiffrement extends Error {
  constructor() {
    super('déchiffrement impossible');
    this.name = 'ErreurDechiffrement';
  }
}

const FORMAT = 0x01;
const LONGUEUR_CLE = 32;
const LONGUEUR_NONCE = 12;
const LONGUEUR_TAG = 16;
const DEBUT_NONCE = 1 + 4;
const DEBUT_CHIFFRE = DEBUT_NONCE + LONGUEUR_NONCE;
const VERSION_MAX = 0xffffffff;
const IDENTIFIANT = /^[a-z_][a-z0-9_]*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Valide le contexte et rend les données associées. Le message ne cite aucune valeur. */
function donneesAssociees(ctx: ContexteChiffrement): Uint8Array {
  const valide =
    ctx.cle.length === LONGUEUR_CLE &&
    Number.isInteger(ctx.version) &&
    ctx.version >= 0 &&
    ctx.version <= VERSION_MAX &&
    IDENTIFIANT.test(ctx.table) &&
    IDENTIFIANT.test(ctx.colonne) &&
    UUID.test(ctx.rowId);
  if (!valide) throw new TypeError('contexte de chiffrement invalide');
  return new TextEncoder().encode(`${ctx.table}|${ctx.colonne}|${ctx.rowId}|${ctx.version}`);
}

export function chiffrer(ctx: ContexteChiffrement, clair: Uint8Array): Uint8Array {
  const aad = donneesAssociees(ctx);
  const nonce = new Uint8Array(randomBytes(LONGUEUR_NONCE));
  const { chiffre, tag } = chiffrerGcm(ctx.cle, nonce, aad, clair);
  const sortie = new Uint8Array(DEBUT_CHIFFRE + chiffre.length + LONGUEUR_TAG);
  sortie[0] = FORMAT;
  new DataView(sortie.buffer).setUint32(1, ctx.version);
  sortie.set(nonce, DEBUT_NONCE);
  sortie.set(chiffre, DEBUT_CHIFFRE);
  sortie.set(tag, DEBUT_CHIFFRE + chiffre.length);
  return sortie;
}

export function dechiffrer(ctx: ContexteChiffrement, valeur: Uint8Array): Uint8Array {
  const aad = donneesAssociees(ctx);
  const finChiffre = valeur.length - LONGUEUR_TAG;
  if (finChiffre < DEBUT_CHIFFRE || valeur[0] !== FORMAT) throw new ErreurDechiffrement();
  const version = new DataView(valeur.buffer, valeur.byteOffset, valeur.byteLength).getUint32(1);
  if (version !== ctx.version) throw new ErreurDechiffrement();
  try {
    return dechiffrerGcm(
      ctx.cle,
      valeur.subarray(DEBUT_NONCE, DEBUT_CHIFFRE),
      aad,
      valeur.subarray(DEBUT_CHIFFRE, finChiffre),
      valeur.subarray(finChiffre),
    );
  } catch {
    throw new ErreurDechiffrement();
  }
}
