#!/usr/bin/env node
// Licences des dépendances compatibles AGPL-3.0-or-later (ADR-0008). Sans dépendance.
// Lit package-lock.json (lockfileVersion 2 ou 3). Usage : node tools/licenses/check.mjs
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Licences dont le code peut être combiné dans une œuvre distribuée sous AGPL-3.0-or-later.
const ALLOWED = new Set([
  'MIT', 'MIT-0', 'ISC', '0BSD', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'Zlib', 'Unlicense',
  'CC0-1.0', 'CC-BY-4.0', 'BlueOak-1.0.0', 'Python-2.0', 'MPL-2.0',
  'LGPL-2.1-or-later', 'LGPL-3.0-only', 'LGPL-3.0-or-later',
  'GPL-3.0-only', 'GPL-3.0-or-later', 'AGPL-3.0-only', 'AGPL-3.0-or-later',
]);

// Expression SPDX simple : « A OR B » acceptée si une branche l'est, « A AND B » si toutes le sont.
export function isAllowed(expr) {
  if (typeof expr !== 'string' || !expr.trim()) return false;
  const e = expr.trim().replace(/^\((.*)\)$/, '$1');
  if (/\sOR\s/.test(e)) return e.split(/\s+OR\s+/).some(isAllowed);
  if (/\sAND\s/.test(e)) return e.split(/\s+AND\s+/).every(isAllowed);
  return ALLOWED.has(e);
}

export function checkLicenses(root) {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const errors = [];
  for (const [path, p] of Object.entries(lock.packages ?? {})) {
    if (!path.startsWith('node_modules/') || p.link) continue;
    const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
    const id = `${name}@${p.version}`;
    if (!p.license) errors.push(`${id} : licence absente`);
    else if (!isAllowed(p.license)) errors.push(`${id} : licence « ${p.license} » non compatible AGPL`);
  }
  return { errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const { errors } = checkLicenses(root);
  for (const e of errors) console.log(`✗ ${e}`);
  console.log(errors.length ? `${errors.length} dépendance(s) à licence non compatible.` : 'Licences des dépendances : toutes compatibles AGPL.');
  process.exit(errors.length ? 1 : 0);
}
