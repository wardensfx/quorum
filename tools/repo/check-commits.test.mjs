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

test('REQ-GOV-001/AC1 le script est exécutable, comme la CI l\'appelle directement', () => {
  const r = spawnSync(script, ['HEAD', 'HEAD'], { encoding: 'utf8' });
  assert.notEqual(r.error?.code, 'EACCES', 'tools/repo/check-commits.sh doit avoir le bit exécutable dans Git');
});

test('une attribution d\'outil ou d\'agent dans un commit est rejetée', () => {
  const r = repoWith('feat: x\n\nCo-Authored-By: Assistant <noreply@anthropic.com>\nSigned-off-by: T <t@example.org>');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /attribution d'outil ou d'agent interdite/);
});

test('un lien de session d\'agent dans un commit est rejeté', () => {
  const r = repoWith('feat: x\n\nhttps://example.org/code/session_0123abcd\n\nSigned-off-by: T <t@example.org>');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /attribution d'outil ou d'agent interdite/);
});

test('un co-auteur humain dont le nom contient « ai » est accepté', () => {
  const r = repoWith('feat: x\n\nCo-Authored-By: Claire Haie <claire@example.org>\nSigned-off-by: T <t@example.org>');
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stderr, /unbound variable/);
});

test('le commit de fusion synthétique créé par GitHub pour une PR est ignoré', () => {
  const dir = mkdtempSync(join(tmpdir(), 'commits-'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.org', ...a], { cwd: dir, stdio: 'ignore' });
  git('init', '-q', '-b', 'main');
  git('commit', '-q', '--allow-empty', '-m', 'base');
  git('checkout', '-q', '-b', 'pr');
  git('commit', '-q', '--allow-empty', '-m', 'feat: x\n\nSigned-off-by: T <t@example.org>');
  git('checkout', '-q', 'main');
  git('commit', '-q', '--allow-empty', '-m', 'autre\n\nSigned-off-by: T <t@example.org>');
  git('merge', '-q', '--no-ff', '-m', 'Merge pr into main', 'pr');
  const r = spawnSync('bash', [script, 'HEAD~1', 'HEAD'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
});
