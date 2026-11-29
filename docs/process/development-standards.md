# Normes de développement

## 1. TDD intégral (red → green → refactor)

**Règle : aucune ligne de code de production sans un test qui échouait juste avant.**

1. **Red** : écrire le plus petit test qui exprime le comportement attendu, idéalement un critère
   d'acceptation `REQ-…/ACn`. Le lancer et **constater qu'il échoue pour la bonne raison**.
2. **Green** : écrire le code minimal qui le fait passer.
3. **Refactor** : nettoyer le code *et* les tests, sans changer de comportement, tests au vert.

### Ce que ça implique concrètement

- Un bug corrigé commence par un test de non-régression qui le reproduit.
- Un test nommé d'après une exigence porte son identifiant : `test("REQ-LEG-006/AC1 refuse au-delà du plafond", …)`.
- Les **tests d'acceptation** (`features/*.feature`, tests `REQ-…`) sont la spécification vivante :
  on ne les affaiblit pas pour faire passer du code. Les modifier relève d'un changement d'exigence (CODEOWNERS).
- **Interdits** : `skip`/`only` commités, assertions vides, snapshots régénérés sans relecture,
  mocks qui testent le mock.
- On teste par le comportement public, pas l'implémentation. On ne mocke que ce qu'on ne possède pas
  (horloge, e-mail, autorité d'horodatage) via des ports injectés.

### Pyramide et outils

| Niveau | Outil | Portée |
|---|---|---|
| Unitaire | Vitest | Logique pure : règles, scellement, crypto |
| Propriétés | fast-check | Invariants : altération détectée, chaîne vérifiable, destruction de clé irréversible |
| Intégration | Vitest + PostgreSQL éphémère (Testcontainers) | Repositories, triggers d'ajout seul, rôles SQL |
| Acceptation | Gherkin + Playwright | Parcours, budgets d'interaction, accessibilité (axe-core) |
| Mutation | Stryker | Qualité des tests sur les modules critiques |

### Seuils bloquants en CI

| Périmètre | Lignes | Branches | Score de mutation |
|---|---|---|---|
| `packages/seal`, `packages/crypto`, `packages/rules` | 100 % | 100 % | ≥ 85 % |
| Reste du code | ≥ 90 % | ≥ 85 % | suivi, non bloquant |

La couverture n'est pas un objectif, c'est un **filet** : 100 % sur le critique signifie
« aucune ligne non spécifiée par un test », ce que le TDD produit naturellement.

## 2. Qualité du code

- TypeScript `strict`, aucun `any` non justifié (`// eslint-disable-next-line` + raison).
- Architecture hexagonale : domaine pur, adaptateurs aux bords. Règles vérifiées par dependency-cruiser
  (ex. : `packages/ballot-secret` ne peut pas importer le module des membres de `packages/core`).
- Aucune donnée sensible dans les logs (règle de lint dédiée).
- En-têtes SPDX ou couverture par `REUSE.toml` (vérifié par `reuse lint`).

## 3. Définition de « terminé »

Une tâche est terminée quand :

- [ ] les critères d'acceptation des exigences visées sont couverts par des tests qui passent ;
- [ ] la matrice de traçabilité est à jour (`npm run trace:strict` au vert) ;
- [ ] l'ADR est rédigé si une décision structurante a été prise ;
- [ ] la documentation utilisateur est mise à jour si le comportement visible change ;
- [ ] un changeset est ajouté si le changement est visible dans une release ;
- [ ] la PR est relue et approuvée selon CODEOWNERS.
