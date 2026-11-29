# Contribuer à Quorum

Merci ! Ce projet produit des preuves juridiques : la rigueur prime sur la vitesse.
Lisez ces documents avant votre première PR :

1. [Normes de développement (TDD)](docs/process/development-standards.md)
2. [Branches, commits et PR (trunk-based)](docs/process/branching-and-prs.md)
3. [Exigences et traçabilité](docs/process/requirements.md)
4. [Releases](docs/process/releases.md)

## En bref

- **TDD obligatoire** : pas de code de production sans un test qui échouait d'abord.
- **Trunk-based** : branches courtes (moins de 2 jours), petites PR, `main` toujours livrable.
- **Conventional Commits** pour les titres de PR (on fusionne en squash).
- **Toute PR cite les exigences impactées** (`REQ-…`) ou indique `Aucune`.
- **DCO** : chaque commit est signé `Signed-off-by:` (`git commit -s`). Pas de CLA.
  En signant, vous attestez avoir le droit de soumettre ce code sous la licence du projet
  ([developercertificate.org](https://developercertificate.org)).

## Règles valables pour toute contribution, assistée par un outil ou non

- **Ne jamais affaiblir, désactiver ou supprimer un test existant** pour faire passer du code.
  Si un test semble faux, le dire dans la PR et demander une décision.
- Ne pas modifier `docs/requirements/` (hors ajout en `proposed`), `docs/spec/`, `test-vectors/`,
  le statut d'un ADR, les licences ou `CODEOWNERS` sans que l'issue le demande explicitement.
- Les bots de mise à jour des dépendances sont exemptés du `Signed-off-by`.
- Aucun secret ni donnée personnelle réelle dans le code, les tests ou les fixtures.
- Pas de nouvelle dépendance sans justification (licence compatible AGPL, maintenance, taille).
- Rester dans le périmètre de l'issue.
- La configuration personnelle des outils (`CLAUDE.md`, `.claude/`, etc.) n'est pas versionnée.

## Ce qui demande une relecture renforcée

Voir [`CODEOWNERS`](.github/CODEOWNERS) : exigences, scellement, cryptographie, migrations de base
de données, vecteurs de test et spécification. Deux approbations, dont une personne référente du domaine.

## Code de conduite

Le projet adopte le [Contributor Covenant 2.1](https://www.contributor-covenant.org/fr/version/2/1/code_of_conduct/).
Signalements : voir [`GOVERNANCE.md`](GOVERNANCE.md).
