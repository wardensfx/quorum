// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Test de bout en bout de la pile docker compose. Il suppose la pile démarrée par
// `./docker/install.sh` : le job `compose` de la CI le lance avec QUORUM_COMPOSE_E2E=1.
// Sans cette variable (tests unitaires, poste sans Docker), il est ignoré.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { request } from 'node:https';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const actif = process.env.QUORUM_COMPOSE_E2E === '1';
const skip = actif ? false : 'pile non démarrée (QUORUM_COMPOSE_E2E=1 dans le job compose de la CI)';

const SERVICES = ['caddy', 'app', 'worker', 'postgres', 'backup'];

function compose(...args) {
  const r = spawnSync('docker', ['compose', ...args], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

function getHttps(url) {
  return new Promise((ok, ko) => {
    // Certificat de l'autorité interne de Caddy pour localhost : non reconnu par Node, d'où rejectUnauthorized.
    const req = request(url, { rejectUnauthorized: false }, (res) => {
      let corps = '';
      res.on('data', (c) => (corps += c));
      res.on('end', () => ok({ status: res.statusCode, corps }));
    });
    req.on('error', ko);
    req.end();
  });
}

test('REQ-OPS-001/AC1 : la commande d’installation démarre les cinq services, tous sains', { skip }, () => {
  const lignes = compose('ps', '--format', 'json').trim().split('\n').filter(Boolean);
  const etats = Object.fromEntries(lignes.map((l) => JSON.parse(l)).map((s) => [s.Service, s]));
  for (const service of SERVICES) {
    assert.ok(etats[service], `service absent : ${service}`);
    assert.equal(etats[service].State, 'running', `${service} : ${etats[service].State}`);
    assert.equal(etats[service].Health, 'healthy', `${service} : ${etats[service].Health}`);
  }
});

test('REQ-OPS-001/AC1 : le point de santé répond à travers le proxy TLS', { skip }, async () => {
  const r = await getHttps('https://localhost/health');
  assert.equal(r.status, 200, r.corps);
  assert.deepEqual(JSON.parse(r.corps), { status: 'ok', service: 'quorum-web' });
});

test('REQ-OPS-001/AC1 : les secrets Docker sont montés, jamais passés en variable d’environnement', { skip }, () => {
  for (const service of ['app', 'worker', 'postgres', 'backup']) {
    compose('exec', '-T', service, 'test', '-r', '/run/secrets/postgres_password');
    const env = compose('exec', '-T', service, 'env');
    assert.doesNotMatch(env, /^(POSTGRES_PASSWORD|RESTIC_PASSWORD)=/m, `${service} expose un secret en clair`);
  }
  compose('exec', '-T', 'backup', 'test', '-r', '/run/secrets/restic_password');
});

test('REQ-SEC-005/AC2 : la clé maître est montée en secret Docker pour app et worker, jamais en variable', { skip }, () => {
  for (const service of ['app', 'worker']) {
    compose('exec', '-T', service, 'test', '-r', '/run/secrets/quorum_kek');
    const env = compose('exec', '-T', service, 'env');
    assert.doesNotMatch(env, /^(QUORUM_)?KEK=/im, `${service} expose la clé maître en variable`);
  }
  compose('exec', '-T', 'postgres', 'test', '!', '-e', '/run/secrets/quorum_kek');
});

test('REQ-SEC-005/AC2 : app et worker refusent de démarrer si la clé est passée en variable d’environnement', { skip }, () => {
  const fausseCle = 'ab'.repeat(32);
  for (const service of ['app', 'worker']) {
    const r = spawnSync(
      'docker',
      ['compose', 'run', '--rm', '--no-deps', '-T', '-e', `QUORUM_KEK=${fausseCle}`, service],
      { cwd: root, encoding: 'utf8', timeout: 60_000 },
    );
    assert.equal(r.status, 1, `${service} a démarré malgré QUORUM_KEK : ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /ne peut pas démarrer.*QUORUM_KEK/);
    assert.ok(!`${r.stdout}${r.stderr}`.includes(fausseCle), `${service} affiche la clé`);
  }
});

test('REQ-OPS-001/AC1 : la sauvegarde initiale est faite dans un dépôt restic chiffré', { skip }, () => {
  const sortie = compose('exec', '-T', 'backup', 'restic', 'snapshots', '--json');
  const instantanes = JSON.parse(sortie);
  assert.ok(instantanes.length >= 1, 'aucun instantané restic');
});
