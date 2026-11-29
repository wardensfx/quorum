// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Preuve que les seuils de docs/process/development-standards.md font bien échouer :
// chaque test monte un mini-dépôt jetable et lance les vrais outils avec la configuration du dépôt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { CRITIQUES, couverture, mutationCritique, mutationReste } from './seuils.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const vitestBin = join(root, 'node_modules', 'vitest', 'vitest.mjs');
const strykerBin = join(root, 'node_modules', '@stryker-mutator', 'core', 'bin', 'stryker.js');

function depot(files) {
  const dir = mkdtempSync(join(tmpdir(), 'seuils-'));
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  return dir;
}

function couvrir(files) {
  const dir = depot(files);
  return spawnSync(
    process.execPath,
    [vitestBin, 'run', '--coverage', '--config', join(root, 'vitest.config.ts'), '--coverage.reporter=text'],
    { cwd: dir, encoding: 'utf8' },
  );
}

// Une fonction à deux branches dont le test n'exerce qu'une seule : 1 ligne sur 5 et 1 branche sur 2 non couvertes.
const partiel = {
  src: 'export function signe(n: number): string {\n  if (n < 0) {\n    return "négatif";\n  }\n  return "positif";\n}\n',
  test: "import { test, expect } from 'vitest';\nimport { signe } from '../src/index.ts';\ntest('positif', () => { expect(signe(1)).toBe('positif'); });\n",
};

// Dix lignes sans branche, dont une seule non exercée : 90 % de lignes, 100 % de branches.
const presqueComplet = {
  src:
    'export function a(): number {\n  const x = 1;\n  const y = 2;\n  const z = 3;\n  const w = 4;\n  const v = 5;\n  const u = 6;\n  const t = 7;\n  const s = 8;\n  return x + y + z + w + v + u + t + s;\n}\n' +
    'export function jamais(): number {\n  return 0;\n}\n',
  test: "import { test, expect } from 'vitest';\nimport { a } from '../src/index.ts';\ntest('a', () => { expect(a()).toBe(36); });\n",
};

test('les seuils sont ceux des standards de développement', () => {
  assert.deepEqual(CRITIQUES, ['seal', 'crypto', 'rules']);
  assert.equal(couverture.lines, 90);
  assert.equal(couverture.branches, 85);
  assert.deepEqual(couverture['packages/{seal,crypto,rules}/src/**'], { lines: 100, branches: 100 });
  assert.equal(mutationCritique.break, 85);
  assert.equal(mutationReste.break, null, 'la mutation hors critique est suivie, non bloquante');
});

for (const pkg of CRITIQUES) {
  test(`couverture : packages/${pkg} sous 100 % de branches fait échouer`, () => {
    const r = couvrir({ [`packages/${pkg}/src/index.ts`]: partiel.src, [`packages/${pkg}/test/index.test.ts`]: partiel.test });
    assert.notEqual(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /threshold/i);
  });
}

test('couverture : un module critique à 100 % passe', () => {
  const complet = partiel.test.replace("});\n", "});\ntest('négatif', () => { expect(signe(-1)).toBe('négatif'); });\n");
  const r = couvrir({ 'packages/seal/src/index.ts': partiel.src, 'packages/seal/test/index.test.ts': complet });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('couverture : hors critique, 90 % de lignes est toléré', () => {
  const r = couvrir({ 'packages/web/src/index.ts': presqueComplet.src, 'packages/web/test/index.test.ts': presqueComplet.test });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('couverture : le même code dans un module critique fait échouer', () => {
  const r = couvrir({ 'packages/crypto/src/index.ts': presqueComplet.src, 'packages/crypto/test/index.test.ts': presqueComplet.test });
  assert.notEqual(r.status, 0, r.stdout + r.stderr);
});

test('couverture : hors critique, sous 85 % de branches fait échouer', () => {
  const r = couvrir({ 'packages/web/src/index.ts': partiel.src, 'packages/web/test/index.test.ts': partiel.test });
  assert.notEqual(r.status, 0, r.stdout + r.stderr);
});

test('mutation : un module critique sous 85 % de score fait échouer', () => {
  // Le test couvre tout mais n'assertit rien : aucun mutant n'est tué.
  const dir = depot({
    'packages/seal/src/index.ts': 'export function double(n: number): number {\n  return n * 2;\n}\n',
    'packages/seal/test/index.test.ts':
      "import { test } from 'vitest';\nimport { double } from '../src/index.ts';\ntest('appel', () => { double(2); });\n",
  });
  const r = spawnSync(process.execPath, [strykerBin, 'run', join(root, 'stryker.config.mjs')], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /break/i);
});
