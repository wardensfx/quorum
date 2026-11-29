// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import { json, type RequestHandler } from '@sveltejs/kit';
import { etatSante } from '../../lib/server/sante.ts';

export const GET: RequestHandler = () => json(etatSante(), { headers: { 'cache-control': 'no-store' } });
