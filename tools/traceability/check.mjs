#!/usr/bin/env node
// Contrôle de traçabilité exigences ↔ tests. Sans dépendance.
// Usage : node tools/traceability/check.mjs [--strict] [--base <ref>] [--matrix <fichier.md>]
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, basename, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REQ_DIR = 'docs/requirements';
const TEST_ROOTS = ['packages', 'features', 'tools'];
const EXCLUDE = [join('tools', 'traceability')];
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$|\.feature$/;
const REF = /\b(REQ-[A-Z]+-\d{3})\/(AC\d+)\b/g;
const REQ_FILE = /^REQ-[A-Z]+-\d{3}\.md$/;

export function parseFrontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) v = v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
    else if (v === 'true' || v === 'false') v = v === 'true';
    else if (v === 'null' || v === '') v = null;
    out[kv[1]] = v;
  }
  return out;
}

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc); else acc.push(p);
  }
  return acc;
}

export function loadRequirements(root) {
  const dir = join(root, REQ_DIR);
  const reqs = new Map();
  const errors = [];
  if (!existsSync(dir)) return { reqs, errors };
  for (const name of readdirSync(dir).filter(n => REQ_FILE.test(n)).sort()) {
    const fm = parseFrontMatter(readFileSync(join(dir, name), 'utf8'));
    if (!fm) { errors.push(`${name} : front matter absent`); continue; }
    if (fm.id !== basename(name, '.md')) errors.push(`${name} : l'id « ${fm.id} » ne correspond pas au nom de fichier`);
    for (const k of ['id', 'title', 'level', 'status', 'source']) if (fm[k] == null) errors.push(`${name} : champ « ${k} » manquant`);
    if (!['MUST', 'SHOULD', 'MAY'].includes(fm.level)) errors.push(`${name} : level invalide`);
    if (!['proposed', 'accepted', 'superseded'].includes(fm.status)) errors.push(`${name} : status invalide`);
    if (fm.status === 'superseded' && !fm.superseded_by) errors.push(`${name} : superseded sans superseded_by`);
    if (typeof fm.implemented !== 'boolean') errors.push(`${name} : implemented doit valoir true ou false`);
    fm.acceptance = Array.isArray(fm.acceptance) ? fm.acceptance : [];
    reqs.set(fm.id, fm);
  }
  return { reqs, errors };
}

export function collectRefs(root) {
  const refs = new Map(); // "REQ-X-001/AC1" -> [fichiers]
  for (const r of TEST_ROOTS) {
    for (const file of walk(join(root, r))) {
      const rel = file.slice(root.length + 1);
      if (!TEST_FILE.test(file) || EXCLUDE.some(e => rel.startsWith(e))) continue;
      for (const m of readFileSync(file, 'utf8').matchAll(REF)) {
        const key = `${m[1]}/${m[2]}`;
        if (!refs.has(key)) refs.set(key, []);
        if (!refs.get(key).includes(rel)) refs.get(key).push(rel);
      }
    }
  }
  return refs;
}

export function analyze(root) {
  const { reqs, errors } = loadRequirements(root);
  const refs = collectRefs(root);
  const out = [];
  for (const r of reqs.values()) {
    const covered = r.acceptance.filter(ac => refs.has(`${r.id}/${ac}`));
    const missing = r.acceptance.filter(ac => !refs.has(`${r.id}/${ac}`));
    out.push({ ...r, covered, missing });
    if (r.level === 'MUST' && r.status === 'accepted' && r.implemented) {
      for (const ac of missing) errors.push(`${r.id}/${ac} : exigence implémentée mais critère non couvert par un test`);
    }
  }
  for (const [key, files] of refs) {
    const [id, ac] = key.split('/');
    const r = reqs.get(id);
    if (!r) errors.push(`${key} cité dans ${files.join(', ')} : exigence inexistante`);
    else if (!r.acceptance.includes(ac)) errors.push(`${key} cité dans ${files.join(', ')} : critère inexistant`);
  }
  return { reqs: out, errors };
}

export function compareWithBase(base, head) {
  const errors = [];
  for (const [id, b] of base) {
    const h = head.get(id);
    if (!h) errors.push(`${id} : exigence supprimée (la passer en superseded au lieu de la supprimer)`);
    else if (b.implemented === true && h.implemented !== true) errors.push(`${id} : implemented true → false interdit sans PR req(...) approuvée`);
  }
  return errors;
}

function loadBase(root, ref) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const map = new Map();
  let names;
  try { names = git('ls-tree', '--name-only', `${ref}:${REQ_DIR}`).split('\n').filter(n => REQ_FILE.test(n)); }
  catch { return null; }
  for (const n of names) {
    const fm = parseFrontMatter(git('show', `${ref}:${REQ_DIR}/${n}`));
    if (fm) map.set(fm.id, fm);
  }
  return map;
}

export function renderMatrix({ reqs }) {
  const lines = [
    '# Matrice de traçabilité', '',
    '| Exigence | Niveau | Statut | Implémentée | Critères | Titre |',
    '|---|---|---|---|---|---|',
  ];
  for (const r of reqs) {
    const acs = r.acceptance.map(ac => `${ac} ${r.covered.includes(ac) ? '✓' : '✗'}`).join(' ');
    lines.push(`| ${r.id} | ${r.level} | ${r.status} | ${r.implemented ? 'oui' : 'non'} | ${acs} | ${r.title} |`);
  }
  return lines.join('\n') + '\n';
}

function main(argv) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const strict = argv.includes('--strict');
  const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const result = analyze(root);
  const baseRef = opt('--base');
  if (baseRef) {
    const base = loadBase(root, baseRef);
    if (base) result.errors.push(...compareWithBase(base, new Map(result.reqs.map(r => [r.id, r]))));
    else console.log(`(base ${baseRef} introuvable : comparaison ignorée)`);
  }
  const matrix = opt('--matrix');
  if (matrix) { mkdirSync(dirname(join(root, matrix)), { recursive: true }); writeFileSync(join(root, matrix), renderMatrix(result)); }

  const impl = result.reqs.filter(r => r.implemented).length;
  const todo = result.reqs.filter(r => r.status === 'accepted' && !r.implemented).length;
  console.log(`${result.reqs.length} exigences — ${impl} implémentées, ${todo} acceptées à implémenter.`);
  for (const e of result.errors) console.log(`✗ ${e}`);
  if (strict && result.errors.length) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
