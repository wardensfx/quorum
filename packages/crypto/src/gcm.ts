// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Primitive AES-256-GCM (NIST SP 800-38D), nonce de 96 bits et tag de 128 bits.
// Interne au paquet : le code applicatif passe par aead.ts, qui tire le nonce et lie le contexte.
import { createCipheriv, createDecipheriv } from 'node:crypto';

const ALGORITHME = 'aes-256-gcm';
const LONGUEUR_TAG = 16;

/** Copie dans un tampon neuf : un Buffer de Node peut être une vue sur un pool partagé. */
function copie(...morceaux: Uint8Array[]): Uint8Array {
  const sortie = new Uint8Array(morceaux.reduce((n, m) => n + m.length, 0));
  let position = 0;
  for (const morceau of morceaux) {
    sortie.set(morceau, position);
    position += morceau.length;
  }
  return sortie;
}

export function chiffrerGcm(
  cle: Uint8Array,
  nonce: Uint8Array,
  aad: Uint8Array,
  clair: Uint8Array,
): { chiffre: Uint8Array; tag: Uint8Array } {
  // Au chiffrement, GCM produit par défaut un tag de 16 octets ; seul le déchiffrement doit l'exiger.
  const chiffreur = createCipheriv(ALGORITHME, cle, nonce);
  chiffreur.setAAD(aad);
  const chiffre = copie(chiffreur.update(clair), chiffreur.final());
  return { chiffre, tag: copie(chiffreur.getAuthTag()) };
}

/** Lève une erreur si le tag ne s'authentifie pas ; aucun octet de clair n'est rendu dans ce cas. */
export function dechiffrerGcm(
  cle: Uint8Array,
  nonce: Uint8Array,
  aad: Uint8Array,
  chiffre: Uint8Array,
  tag: Uint8Array,
): Uint8Array {
  const dechiffreur = createDecipheriv(ALGORITHME, cle, nonce, { authTagLength: LONGUEUR_TAG });
  dechiffreur.setAAD(aad);
  dechiffreur.setAuthTag(tag);
  const debut = dechiffreur.update(chiffre);
  const fin = dechiffreur.final();
  return copie(debut, fin);
}
