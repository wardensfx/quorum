import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-commits.sh');

function repoWith(message, author = 'T <t@example.org>') {
  const dir = mkdtempSync(join(tmpdir(), 'commits-'));
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
  git('init', '-q', '-b', 'main');
  git('-c', 'user.name=T', '-c', 'user.email=t@example.org', 'commit', '-q', '--allow-empty', '-m', 'base');
  git('-c', 'user.name=T', '-c', 'user.email=t@example.org', 'commit', '-q', '--allow-empty', '--author', author, '-m', message);
  return spawnSync('bash', [script, 'HEAD~1', 'HEAD'], { cwd: dir, encoding: 'utf8' });
}

test('REQ-GOV-001/AC1 un commit sans Signed-off-by est rejeté', () => {
  const r = repoWith('feat: x');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /Signed-off-by manquant/);
});

test('un commit avec Signed-off-by est accepté', () => {
  const r = repoWith('feat: x\n\nSigned-off-by: T <t@example.org>');
  assert.equal(r.status, 0, r.stdout);
});

test('REQ-GOV-001/AC2 un bot de dépendances est exempté du Signed-off-by', () => {
  const r = repoWith('chore(deps): pin dependencies', 'renovate[bot] <29139614+renovate[bot]@users.noreply.github.com>');
  assert.equal(r.status, 0, r.stdout);
});
