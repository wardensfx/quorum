// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Règles d'architecture (hexagonale) vérifiées en CI. Voir docs/process/development-standards.md.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domaine-sans-adaptateur',
      comment: 'Le domaine (core, rules, seal, crypto, ballot-secret) n\'importe jamais un adaptateur (web, worker, verify-cli).',
      severity: 'error',
      from: { path: '^packages/(core|rules|seal|crypto|ballot-secret)/' },
      to: { path: '^packages/(web|worker|verify-cli)/' },
    },
    {
      name: 'vote-secret-sans-membres',
      comment: 'Le vote secret ne doit avoir aucun accès à l\'identité des membres (REQ-LEG-011).',
      severity: 'error',
      from: { path: '^packages/ballot-secret/' },
      to: { path: '^packages/core/src/members/' },
    },
    {
      name: 'pas-de-cycle',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(node_modules|dist|build|coverage|\.svelte-kit)/' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { extensions: ['.ts', '.js', '.mjs'] },
  },
};
