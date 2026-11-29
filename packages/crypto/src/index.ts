// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

export { chiffrer, dechiffrer, ErreurDechiffrement, type ContexteChiffrement } from './aead.ts';
export { deriverCleIndex, indexAveugle, normaliserEmail } from './index-aveugle.ts';
export type { CleIndex, IndexAveugle } from './index-aveugle.ts';
export { chargerCles, CleMaitre, DOSSIER_SECRETS, ErreurChargementCles } from './secrets.ts';
export type { ClesMaitres, CodeErreurCles, SourcesCles } from './secrets.ts';
