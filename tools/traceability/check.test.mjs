import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseFrontMatter, analyze, compareWithBase, renderMatrix } from './check.mjs';

function req({ id, level = 'MUST', status = 'accepted', implemented = false, acceptance = ['AC1'], superseded_by = 'null' }) {
  return `---\nid: ${id}\ntitle: Titre ${id}\nlevel: ${level}\nstatus: ${status}\nimplemented: ${implemented}\nsource: test\nsuperseded_by: ${superseded_by}\nacceptance: [${acceptance.join(', ')}]\n---\nÉnoncé.\n`;
}

function repo(files) {
  const root = mkdtempSync(join(tmpdir(), 'trace-'));
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(join(root, p, '..'), { recursive: true });
    writeFileSync(join(root, p), c);
  }
  return root;
}

test('parseFrontMatter lit scalaires, booléens, null et listes', () => {
  const fm = parseFrontMatter(req({ id: 'REQ-LEG-001', acceptance: ['AC1', 'AC2'] }));
  assert.equal(fm.id, 'REQ-LEG-001');
  assert.equal(fm.implemented, false);
  assert.equal(fm.superseded_by, null);
  assert.deepEqual(fm.acceptance, ['AC1', 'AC2']);
});

test('une exigence MUST implémentée sans test fait échouer le mode strict', () => {
  const root = repo({ 'docs/requirements/REQ-LEG-001.md': req({ id: 'REQ-LEG-001', implemented: true }) });
  const r = analyze(root);
  assert.ok(r.errors.some(e => e.includes('REQ-LEG-001/AC1')));
});

test('une exigence couverte par un test portant son identifiant passe', () => {
  const root = repo({
    'docs/requirements/REQ-LEG-001.md': req({ id: 'REQ-LEG-001', implemented: true }),
    'packages/core/proxy.test.ts': `test("REQ-LEG-001/AC1 refuse", () => {})`,
  });
  assert.deepEqual(analyze(root).errors, []);
});

test('une exigence non implémentée sans test est signalée sans erreur', () => {
  const root = repo({ 'docs/requirements/REQ-LEG-001.md': req({ id: 'REQ-LEG-001' }) });
  const r = analyze(root);
  assert.deepEqual(r.errors, []);
  assert.equal(r.reqs[0].missing.length, 1);
});

test('un test citant une exigence ou un critère inexistant est une erreur', () => {
  const root = repo({
    'docs/requirements/REQ-LEG-001.md': req({ id: 'REQ-LEG-001' }),
    'features/x.feature': `@REQ-LEG-001/AC9 @REQ-SEC-999/AC1\nScenario: x`,
  });
  const errs = analyze(root).errors.join('\n');
  assert.match(errs, /REQ-LEG-001\/AC9/);
  assert.match(errs, /REQ-SEC-999/);
});

test("l'identifiant doit correspondre au nom du fichier", () => {
  const root = repo({ 'docs/requirements/REQ-LEG-002.md': req({ id: 'REQ-LEG-001' }) });
  assert.ok(analyze(root).errors.some(e => e.includes('nom de fichier')));
});

test('une exigence remplacée doit indiquer son remplaçant', () => {
  const root = repo({ 'docs/requirements/REQ-LEG-001.md': req({ id: 'REQ-LEG-001', status: 'superseded' }) });
  assert.ok(analyze(root).errors.some(e => e.includes('superseded_by')));
});

test('repasser implemented de true à false ou supprimer une exigence est bloqué', () => {
  const base = new Map([
    ['REQ-LEG-001', { id: 'REQ-LEG-001', implemented: true }],
    ['REQ-LEG-002', { id: 'REQ-LEG-002', implemented: false }],
    ['REQ-LEG-003', { id: 'REQ-LEG-003', implemented: true }],
  ]);
  const head = new Map([
    ['REQ-LEG-001', { id: 'REQ-LEG-001', implemented: false }],
    ['REQ-LEG-002', { id: 'REQ-LEG-002', implemented: false }],
  ]);
  const errs = compareWithBase(base, head).join('\n');
  assert.match(errs, /REQ-LEG-001.*true → false/);
  assert.doesNotMatch(errs, /REQ-LEG-002/);
  assert.match(errs, /REQ-LEG-003.*supprimée/);
});

test('la matrice liste chaque exigence et ses critères couverts', () => {
  const root = repo({
    'docs/requirements/REQ-LEG-001.md': req({ id: 'REQ-LEG-001', implemented: true, acceptance: ['AC1', 'AC2'] }),
    'packages/core/a.test.ts': `"REQ-LEG-001/AC1"`,
  });
  const md = renderMatrix(analyze(root));
  assert.match(md, /\| REQ-LEG-001 \|/);
  assert.match(md, /AC1 ✓/);
  assert.match(md, /AC2 ✗/);
});
