# Quorum

Procurations, émargement hybride, votes et procès-verbaux **à valeur probante** pour les
assemblées générales et réunions d'associations. Libre (AGPL-3.0), auto-hébergeable en Docker,
compatible avec n'importe quel outil de visio ou de présentation.

> Statut : **cadrage** — exigences et décisions d'architecture en cours, pas encore de code produit.

## Où trouver quoi

| Besoin | Emplacement |
|---|---|
| **Contexte, analyse et décisions** (à lire en premier) | [`docs/CONTEXT.md`](docs/CONTEXT.md) |
| Ce que le produit **doit** faire (exigences numérotées, sources légales) | [`docs/requirements/`](docs/requirements/) |
| **Pourquoi** on a fait tel choix (ADR) | [`docs/adr/`](docs/adr/) |
| Format de scellement et d'export (spécification vérifiable par un tiers) | [`docs/spec/`](docs/spec/) |
| Normes de développement : TDD, trunk-based, PR, releases | [`docs/process/`](docs/process/) |
| Contribuer | [`CONTRIBUTING.md`](CONTRIBUTING.md) |
| Gouvernance, sécurité | [`GOVERNANCE.md`](GOVERNANCE.md), [`SECURITY.md`](SECURITY.md) |

## Licences

- Code : **AGPL-3.0-or-later** ([`LICENSE`](LICENSE))
- Documentation : **CC BY-SA 4.0**
- Modèles juridiques et RGPD (`docs/compliance/templates/`) : **CC0 1.0**, librement réutilisables par toute association

Le dépôt suit la spécification [REUSE](https://reuse.software) (voir [`REUSE.toml`](REUSE.toml)).
Choix motivés dans [ADR-0008](docs/adr/0008-licences.md).

## Installer (docker compose)

Prérequis : Docker avec le plugin compose, un shell POSIX (sous Windows : Git Bash ou WSL).

```sh
./docker/install.sh
```

Cette commande unique génère les secrets absents dans `secrets/`, construit les images et démarre
la pile, puis attend que tous les services soient sains : `caddy` (proxy TLS), `app` (SvelteKit),
`worker`, `postgres` et `backup` (pg_dump vers un dépôt restic chiffré). L'application répond sur
`https://localhost` (certificat de l'autorité interne de Caddy). Pour un vrai domaine :
`QUORUM_DOMAINE=ag.example.org ./docker/install.sh`.

```mermaid
flowchart LR
  N[Navigateur] -->|HTTPS| C[caddy]
  C --> A[app]
  A --> P[(postgres)]
  W[worker] --> P
  B[backup] -->|pg_dump| P
  B --> R[(dépôt restic chiffré)]
```

Les secrets (`secrets/postgres_password`, `secrets/restic_password`) sont montés comme secrets
Docker, jamais passés en variables d'environnement. **Conservez `secrets/restic_password` hors du
serveur** : sans lui, les sauvegardes sont illisibles.

## Vérifier la traçabilité des exigences

```sh
node tools/traceability/check.mjs          # rapport
node tools/traceability/check.mjs --strict # échoue si une exigence implémentée n'est plus couverte
node --test 'tools/**/*.test.mjs'                         # tests de l'outil lui-même
```
