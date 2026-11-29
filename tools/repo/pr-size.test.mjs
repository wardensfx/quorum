import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'pr-size.sh');

test('le script de taille de PR est exécutable, comme la CI l\'appelle directement', () => {
  const r = spawnSync(script, ['HEAD', 'HEAD'], { encoding: 'utf8' });
  assert.notEqual(r.error?.code, 'EACCES', 'tools/repo/pr-size.sh doit avoir le bit exécutable dans Git');
});
