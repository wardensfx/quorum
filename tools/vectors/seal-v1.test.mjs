// Seconde implémentation du profil de scellement v1 (docs/spec/seal-format.md §1 à §7),
// écrite d'après la spec seulement, sans dépendance ni code partagé avec le générateur Python.
// Elle recalcule chaque vecteur de test-vectors/seal/v1/ et doit refuser chaque cas invalide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'test-vectors', 'seal', 'v1');
const lire = (nom) => JSON.parse(readFileSync(join(dir, nom), 'utf8'));

const sha256 = (...parts) => {
  const h = createHash('sha256');
  for (const p of parts) h.update(p);
  return h.digest();
};
const utf8 = (s) => Buffer.from(s, 'utf8');
const ds = (tag) => Buffer.concat([utf8(tag), Buffer.from([0])]);
const hex = (b) => Buffer.from(b).toString('hex');

// --- canon : JCS restreint au sous-ensemble v1 -------------------------------------
const NOM = /^[a-z][a-z0-9_]{0,62}$/;
const BORNE = Number.MAX_SAFE_INTEGER; // 2^53 − 1

function ser(v) {
  if (v === null) return 'null';
  if (v === true) return 'true';
  if (v === false) return 'false';
  if (typeof v === 'number') {
    if (!Number.isInteger(v)) throw new RangeError('nombre non entier');
    if (Math.abs(v) > BORNE) throw new RangeError('entier hors bornes');
    return Object.is(v, -0) ? '0' : String(v);
  }
  if (typeof v === 'string') return chaine(v);
  if (Array.isArray(v)) return `[${v.map(ser).join(',')}]`;
  if (typeof v === 'object') {
    const noms = Object.keys(v);
    for (const n of noms) if (!NOM.test(n)) throw new RangeError(`nom de membre refusé : ${n}`);
    noms.sort();
    return `{${noms.map((n) => `${chaine(n)}:${ser(v[n])}`).join(',')}}`;
  }
  throw new TypeError('type non pris en charge');
}

function chaine(s) {
  if (!s.isWellFormed()) throw new RangeError('surrogate isolé');
  if (s.normalize('NFC') !== s) throw new RangeError('chaîne non NFC');
  const courts = { '"': '\\"', '\\': '\\\\', '\b': '\\b', '\t': '\\t', '\n': '\\n', '\f': '\\f', '\r': '\\r' };
  let out = '"';
  for (const c of s) {
    const code = c.codePointAt(0);
    if (courts[c]) out += courts[c];
    else if (code < 0x20) out += `\\u${code.toString(16).padStart(4, '0')}`;
    else out += c;
  }
  return `${out}"`;
}

const canon = (v) => utf8(ser(v));

// --- Empreintes ---------------------------------------------------------------------
const commit = (selHex, sensibles) =>
  Object.keys(sensibles).length === 0
    ? null
    : hex(sha256(ds('quorum.commit.v1'), Buffer.from(selHex, 'hex'), canon(sensibles)));
const genese = (chainId) => hex(sha256(ds('quorum.genesis.v1'), utf8(chainId)));

// --- Merkle : vérification de preuve RFC 9162 §2.1.3.2 (algorithme distinct du générateur)
const feuille = (b) => sha256(Buffer.from([0]), b);
const noeud = (g, d) => sha256(Buffer.from([1]), g, d);

function racine(feuilles) {
  // Construction itérative par niveaux : équivalente à MTH pour RFC 6962.
  let niveau = feuilles.map(feuille);
  while (niveau.length > 1) {
    const suivant = [];
    for (let i = 0; i + 1 < niveau.length; i += 2) suivant.push(noeud(niveau[i], niveau[i + 1]));
    if (niveau.length % 2 === 1) suivant.push(niveau.at(-1));
    niveau = suivant;
  }
  return niveau[0];
}

function verifierPreuve(index, taille, donnee, preuve, attendue) {
  if (index >= taille) return false;
  let fn = index;
  let sn = taille - 1;
  let r = feuille(donnee);
  for (const p of preuve) {
    if (sn === 0) return false;
    if (fn % 2 === 1 || fn === sn) {
      r = noeud(p, r);
      if (fn % 2 === 0) {
        while (fn % 2 === 0 && fn !== 0) {
          fn >>= 1;
          sn >>= 1;
        }
      }
    } else {
      r = noeud(r, p);
    }
    fn >>= 1;
    sn >>= 1;
  }
  return sn === 0 && r.equals(attendue);
}

// --- Validateurs typés --------------------------------------------------------------
function horodatage(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.\d{3}Z$/.exec(s);
  if (!m) return false;
  const [a, mo, j, h, mi, se] = m.slice(1).map(Number);
  const jours = new Date(Date.UTC(a, mo, 0)).getUTCDate(); // dernier jour du mois mo
  return mo >= 1 && mo <= 12 && j >= 1 && j <= jours && h <= 23 && mi <= 59 && se <= 59;
}
const VALIDATEURS = {
  decimal: (s) => /^(0|-?[1-9][0-9]*(\.[0-9]*[1-9])?|-?0\.[0-9]*[1-9])$/.test(s),
  timestamp: horodatage,
  uuid: (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s),
  uuid_v4: (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s),
  hex: (s) => /^([0-9a-f]{2})*$/.test(s),
};

// --- Tests --------------------------------------------------------------------------

test('REQ-SEC-002/AC3 canon v1 : sérialisation identique aux vecteurs', () => {
  for (const c of lire('canon.json').cases) {
    const b = canon(c.input);
    assert.equal(hex(b), c.canon_hex, c.name);
    assert.equal(b.toString('utf8'), c.canon_utf8, c.name);
    assert.equal(hex(sha256(b)), c.sha256, c.name);
  }
});

test('REQ-SEC-002/AC3 canon v1 : refus de toute valeur hors du sous-ensemble', () => {
  for (const c of lire('invalid.json').cases) assert.throws(() => canon(c.input), RangeError, c.name);
});

test('REQ-SEC-002/AC3 représentations typées : décimaux, horodatages, UUID, hex', () => {
  for (const [type, { valid, invalid }] of Object.entries(lire('values.json').types)) {
    for (const s of valid) assert.ok(VALIDATEURS[type](s), `${type} valide : ${s}`);
    for (const s of invalid) assert.ok(!VALIDATEURS[type](s), `${type} invalide : ${s}`);
  }
});

test('REQ-SEC-002/AC2 engagement salé avec séparation de domaine', () => {
  for (const c of lire('commit.json').cases) {
    assert.equal(
      hex(Buffer.concat([ds('quorum.commit.v1'), Buffer.from(c.salt, 'hex'), canon(c.sensitive)])),
      c.preimage_hex,
      c.name,
    );
    assert.equal(commit(c.salt, c.sensitive), c.commit, c.name);
  }
});

test('REQ-SEC-002/AC1 genèse de chaque type de chaîne', () => {
  for (const c of lire('genesis.json').cases) assert.equal(genese(c.chain_id), c.prev_0, c.chain_id);
});

test('REQ-SEC-002/AC1 chaînes : engagement, objet scellé, empreinte et chaînage', () => {
  for (const { chain_id: chainId, rows } of lire('chains.json').chains) {
    let prev = genese(chainId);
    rows.forEach((r, n) => {
      assert.equal(r.n, n);
      assert.equal(r.prev, prev);
      const k = r.sensitive ? commit(r.salt, r.sensitive) : null;
      assert.equal(k, r.commit, `${chainId}#${n} commit`);
      const objet = { type: 'quorum.seal', profile: r.profile, row: r.row, n, clear: r.clear, commit: k, prev };
      assert.equal(canon(objet).toString('utf8'), r.canon_utf8, `${chainId}#${n} canon`);
      assert.equal(hex(sha256(canon(objet))), r.seal, `${chainId}#${n} seal`);
      if (chainId.startsWith('ballots:')) {
        assert.ok(VALIDATEURS.uuid_v4(r.row), 'bulletin : UUIDv4');
        assert.equal(r.commit, null, 'bulletin : aucune colonne sensible');
      }
      prev = r.seal;
    });
  }
});

test('REQ-SEC-002/AC1 une altération de colonne, d’ordre ou de ligne change l’empreinte', () => {
  const [{ chain_id: chainId, rows }] = lire('chains.json').chains;
  const seal = (r, n, prev, clear = r.clear) =>
    hex(sha256(canon({ type: 'quorum.seal', profile: r.profile, row: r.row, n, clear, commit: r.commit, prev })));
  const [r0, r1] = rows;
  assert.notEqual(seal(r1, 1, r0.seal, { ...r1.clear, mode: 'onsite' }), r1.seal, 'colonne');
  assert.notEqual(seal(r1, 0, genese(chainId)), r0.seal, 'ordre');
  assert.notEqual(seal(rows[2], 1, r0.seal), rows[2].seal, 'suppression');
});

test('REQ-SEC-004/AC2 Merkle RFC 6962 : racines et preuves d’inclusion', () => {
  const { trees, anchor_over_chains: ancre } = lire('merkle.json');
  for (const t of trees) {
    const f = t.leaves.map((x) => Buffer.from(x, 'hex'));
    const r = racine(f);
    assert.equal(hex(r), t.root, `racine à ${t.size} feuilles`);
    t.proofs.forEach((p, m) => {
      const preuve = p.map((x) => Buffer.from(x, 'hex'));
      assert.ok(verifierPreuve(m, t.size, f[m], preuve, r), `preuve ${m}/${t.size}`);
      if (t.size > 1) assert.ok(!verifierPreuve((m + 1) % t.size, t.size, f[m], preuve, r), 'mauvais indice');
    });
  }
  const seals = new Map();
  for (const { chain_id: c, rows } of lire('chains.json').chains) for (const r of rows) seals.set(`${c}#${r.n}`, r.seal);
  const ordre = [...seals.keys()].sort((a, b) => {
    const [ca, na] = a.split('#');
    const [cb, nb] = b.split('#');
    return ca < cb ? -1 : ca > cb ? 1 : Number(na) - Number(nb);
  });
  assert.deepEqual(ancre.leaf_order.map((x) => `${x.chain_id}#${x.n}`), ordre, 'ordre des feuilles');
  assert.deepEqual(ancre.leaves, ordre.map((k) => seals.get(k)));
  assert.equal(hex(racine(ancre.leaves.map((x) => Buffer.from(x, 'hex')))), ancre.root, 'racine d’ancrage');
});
