// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

export interface EtatSante {
  status: 'ok';
  service: 'quorum-web';
}

/** État renvoyé par le point de santé, utilisé par le healthcheck Docker et la CI. */
export function etatSante(): EtatSante {
  return { status: 'ok', service: 'quorum-web' };
}
