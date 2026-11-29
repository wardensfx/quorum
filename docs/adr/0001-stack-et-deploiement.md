# ADR-0001 — Stack technique et déploiement

- Statut : proposed
- Date : 2026-11-29
- Exigences liées : REQ-OPS-001, REQ-OPS-002

## Contexte

Petite équipe bénévole, contributions attendues d'autres associations, développement largement
agentique, hébergement auto-géré.

## Décision

- **TypeScript full-stack** (framework web à trancher entre SvelteKit et Next.js dans un ADR dédié), Node 22 LTS.
- **PostgreSQL 16+** : rôles séparés (`app` en ajout seul sur les tables juridiques, `migrator`, `auditor` en lecture).
- **Monorepo** npm workspaces : `packages/core`, `rules`, `seal`, `crypto`, `ballot-secret`, `web`, `worker`, `verify-cli`.
- **Docker compose** : `caddy` (TLS), `app`, `worker`, `postgres`, `backup` (restic) ; secrets Docker.
- Temps réel par SSE (repli simple derrière proxy), WebSocket seulement si nécessaire.

## Alternatives écartées

- Elixir/Phoenix LiveView : excellent pour le temps réel, mais vivier de contributeurs plus réduit.
- Microservices : complexité opérationnelle injustifiée pour un déploiement associatif.
- SQLite : pas de rôles ni de triggers suffisamment riches pour l'ajout seul multi-rôle.

## Conséquences

Un seul langage à maîtriser ; le module `verify-cli` peut être publié seul sur npm et en binaire.
