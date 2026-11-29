// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Seuils bloquants de docs/process/development-standards.md (section « Seuils bloquants en CI »).
// Source unique, lue par vitest.config.ts et les configurations Stryker.

/** Modules critiques : 100 % de lignes et de branches, mutation ≥ 85 % bloquante. */
export const CRITIQUES = ['seal', 'crypto', 'rules'];

const globCritique = `packages/{${CRITIQUES.join(',')}}/src/**`;

/** Seuils de couverture Vitest : globaux pour le reste du code, par motif pour le critique. */
export const couverture = {
  lines: 90,
  branches: 85,
  [globCritique]: { lines: 100, branches: 100 },
};

/** Fichiers soumis à la mutation. */
export const mutationCibles = {
  critique: [`packages/{${CRITIQUES.join(',')}}/src/**/*.ts`, '!**/*.test.ts'],
  reste: ['packages/*/src/**/*.ts', `!${globCritique}`, '!**/*.test.ts'],
};

/** Score de mutation : bloquant sous 85 % pour le critique. */
export const mutationCritique = { high: 95, low: 85, break: 85 };

/** Score de mutation hors critique : suivi, jamais bloquant. */
export const mutationReste = { high: 80, low: 60, break: null };
