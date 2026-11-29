// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ServerInit } from '@sveltejs/kit/hooks';
import { initialiserCles } from './lib/server/cles.ts';

// Exécuté une fois au démarrage du serveur, avant l'ouverture du port (REQ-SEC-005).
export const init: ServerInit = () => {
  initialiserCles();
};
