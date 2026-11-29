// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.svelte-kit/**', '**/coverage/**', 'reports/**'] },
  {
    files: ['packages/**/*.ts'],
    extends: [tseslint.configs.strict],
    rules: {
      // Tout `any` doit être justifié : // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raison
      '@typescript-eslint/no-explicit-any': 'error',
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },
);
