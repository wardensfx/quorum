# Branches, commits et pull requests (trunk-based development)

## Principes

- **Une seule branche durable : `main`.** Elle est toujours livrable et toujours verte.
- **Branches courtes** : moins de 2 jours, une seule intention. Nom : `type/court-descriptif`
  (`feat/procuration-plafond`, `fix/quorum-arrondi`, `docs/adr-0009`).
- **Petites PR** : viser moins de 400 lignes de diff hors tests et fixtures. Au-delà, découper.
- **Fonctionnalités inachevées** : derrière un **feature flag** (désactivé par défaut, listé dans
  `docs/process/feature-flags.md` avec sa date de retrait prévue), jamais dans une branche longue.
- **Pas de branche de release** : on tague `main`. Un correctif passe par `main` puis on tague.

## Commits et titres de PR

- Fusion en **squash** uniquement ; le **titre de la PR** devient le commit sur `main`.
- Titre au format [Conventional Commits](https://www.conventionalcommits.org/fr/) (vérifié en CI) :
  `feat(proxy): refuser une procuration au-delà du plafond (REQ-LEG-006)`.
- Types : `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`, `perf`, `sec`, `req` (changement d'exigence).
- `!` ou `BREAKING CHANGE:` pour toute rupture, **y compris du format d'export ou de scellement**.
- Chaque commit porte `Signed-off-by:` (DCO). Les commits signés (GPG/SSH) sont exigés sur `main`.

## Protection de `main`

Configurée par la personne mainteneuse dans les réglages GitHub (ruleset), **hors dépôt** :
la configuration d'administration n'est pas versionnée ici. Règles en vigueur :

- PR obligatoire, pas de push direct, pas de force-push, pas de suppression, historique linéaire
- Fusion en **squash uniquement**
- Checks requis, branche à jour avec `main` : `test`, `traceability`, `reuse`, `security`, `pr-title`, `pr-hygiene`
- Conversations résolues avant fusion
- Approbations : **0 tant qu'il n'y a qu'une seule personne mainteneuse** (les checks restent bloquants),
  puis 1 ; sur les chemins critiques (CODEOWNERS), 2 dont la personne référente du domaine
- Commits signés exigés dès que la signature est configurée chez les personnes mainteneuses
- Pas de file de fusion : indisponible sur un dépôt de compte personnel ; à activer si le dépôt passe dans une organisation

## Cycle de vie d'une PR

1. Issue cadrée (critères, exigences visées) → branche
2. Commits TDD (le premier commit d'une PR de fonctionnalité contient idéalement le test rouge)
3. PR ouverte tôt en **draft** ; modèle de PR rempli
4. CI verte → passage en « prête » → relecture (sous 2 jours ouvrés)
5. Squash sur `main` → suppression automatique de la branche

## Relecture : ce qu'on vérifie

- Le test exprime-t-il bien l'exigence ? Échouerait-il si le code était faux ?
- Le diff touche-t-il un chemin critique sans ADR ou sans mise à jour de l'exigence ?
- Un test existant a-t-il été affaibli ou supprimé ? (signal d'alerte n°1)
- Données sensibles : chiffrées ? absentes des logs ?

## Entretien du dépôt

- **Renovate** : mises à jour groupées hebdomadaires ; les mises à jour de sécurité passent immédiatement.
- **Branches mortes** : une branche sans activité depuis 7 jours est signalée ; à 14 jours, fermée.
- **Issues** : créées à partir des modèles fournis (tâche cadrée, anomalie, changement d'exigence).
- **Feature flags** : revue mensuelle ; un flag dépassant sa date de retrait bloque la release suivante.
- **Veille réglementaire** : issue trimestrielle automatique (`.github/workflows/regulatory-watch.yml`).
