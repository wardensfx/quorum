// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Mutation des modules critiques (seal, crypto, rules) : bloquante sous 85 %.
import { fileURLToPath } from 'node:url';
import { mutationCibles, mutationCritique } from './tools/quality/seuils.mjs';

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  vitest: { configFile: fileURLToPath(new URL('./vitest.config.ts', import.meta.url)) },
  mutate: mutationCibles.critique,
  thresholds: mutationCritique,
  reporters: ['clear-text', 'progress', 'html'],
  htmlReporter: { fileName: 'reports/mutation/critique.html' },
  tempDirName: '.stryker-tmp',
  cleanTempDir: 'always',
  // Tant qu'un module n'a ni code ni test (début de M0), ne pas échouer à vide.
  allowEmpty: true,
};
