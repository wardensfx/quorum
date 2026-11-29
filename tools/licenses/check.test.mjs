import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkLicenses, isAllowed } from './check.mjs';

function lockWith(packages) {
  const root = mkdtempSync(join(tmpdir(), 'licenses-'));
  writeFileSync(join(root, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'quorum' }, ...packages } }));
  return root;
}

test('les licences permissives et copyleft compatibles AGPL sont acceptées', () => {
  for (const l of ['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'CC0-1.0', 'BlueOak-1.0.0', 'LGPL-3.0-or-later', 'AGPL-3.0-or-later', 'MPL-2.0'])
    assert.equal(isAllowed(l), true, l);
});

test('une expression SPDX « OR » est acceptée si une branche est compatible', () => {
  assert.equal(isAllowed('(MIT OR GPL-2.0-only)'), true);
  assert.equal(isAllowed('MIT AND Apache-2.0'), true);
  assert.equal(isAllowed('MIT AND GPL-2.0-only'), false);
});

test('une licence incompatible AGPL ou absente est refusée', () => {
  for (const l of ['GPL-2.0-only', 'SSPL-1.0', 'BUSL-1.1', 'UNLICENSED', 'CC-BY-NC-4.0', undefined, ''])
    assert.equal(isAllowed(l), false, String(l));
});

test('le contrôle signale chaque dépendance incompatible du package-lock', () => {
  const root = lockWith({
    'node_modules/ok': { version: '1.0.0', license: 'MIT' },
    'node_modules/ko': { version: '2.0.0', license: 'SSPL-1.0' },
    'node_modules/vide': { version: '3.0.0' },
  });
  const { errors } = checkLicenses(root);
  assert.deepEqual(errors.sort(), ['ko@2.0.0 : licence « SSPL-1.0 » non compatible AGPL', 'vide@3.0.0 : licence absente'].sort());
});

test('les packages du monorepo (liens de workspace) sont ignorés', () => {
  const root = lockWith({
    'packages/core': { name: '@quorum/core', version: '0.0.0', license: 'AGPL-3.0-or-later' },
    'node_modules/@quorum/core': { resolved: 'packages/core', link: true },
  });
  assert.deepEqual(checkLicenses(root).errors, []);
});
