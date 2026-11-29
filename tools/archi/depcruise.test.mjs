import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const bin = join(root, 'node_modules', 'dependency-cruiser', 'bin', 'dependency-cruiser.mjs');
const config = join(root, '.dependency-cruiser.cjs');

function cruise(files) {
  const dir = mkdtempSync(join(tmpdir(), 'archi-'));
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  return spawnSync(process.execPath, [bin, '--config', config, '--output-type', 'err', 'packages'], { cwd: dir, encoding: 'utf8' });
}

test('un package de domaine qui importe un adaptateur est refusé', () => {
  const r = cruise({
    'packages/seal/src/index.ts': "import { x } from '../../web/src/index.ts';\nexport const y = x;\n",
    'packages/web/src/index.ts': 'export const x = 1;\n',
  });
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /domaine-sans-adaptateur/);
});

test('le vote secret ne peut pas importer le module des membres', () => {
  const r = cruise({
    'packages/ballot-secret/src/index.ts': "import { m } from '../../core/src/members/index.ts';\nexport const y = m;\n",
    'packages/core/src/members/index.ts': 'export const m = 1;\n',
  });
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /vote-secret-sans-membres/);
});

test('un adaptateur peut importer le domaine', () => {
  const r = cruise({
    'packages/web/src/index.ts': "import { s } from '../../seal/src/index.ts';\nexport const y = s;\n",
    'packages/seal/src/index.ts': 'export const s = 1;\n',
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
