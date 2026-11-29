# Exigences et traçabilité

## Format

Un fichier par exigence dans `docs/requirements/`, nommé d'après son identifiant :

```markdown
---
id: REQ-LEG-006
title: Procuration : plafond et éligibilité
level: MUST            # MUST | SHOULD | MAY
status: accepted       # proposed | accepted | superseded
implemented: false     # passe à true quand le parcours produit complet est prouvé (voir règle 3)
source: Statuts
adr: [ADR-0002]
superseded_by: null
acceptance: [AC1, AC2]
---
Énoncé.

## Critères d'acceptation
- AC1 : …
- AC2 : …
```

Familles : `LEG` (droit associatif, preuve), `RGPD`, `SEC` (sécurité, scellement, crypto),
`UX`, `OPS` (déploiement, sauvegarde), `GOV` (gouvernance du projet).

## Règles

1. **On ne supprime jamais une exigence** : on la passe en `superseded` avec `superseded_by`.
2. **`implemented: true` est irréversible** sans PR de type `req` approuvée par la personne référente.
   La CI compare avec `main` et bloque toute bascule silencieuse de `true` à `false`.
3. **`implemented: true` seulement quand le parcours produit complet est prouvé**, base de données
   comprise (décision du 2026-11-29). Une bibliothèque seule (`seal`, `crypto`…), même couverte à
   100 %, ne bascule aucune exigence.
4. Une exigence `MUST`, `accepted` et `implemented` doit avoir **chaque critère d'acceptation couvert**
   par au moins un test portant `REQ-XXX-NNN/ACn`. Sinon `--strict` échoue.
5. Les tests sont détectés dans `packages/**`, `features/**` et `tools/**` (fichiers de test et `.feature`).
6. La matrice de traçabilité est générée à chaque release et jointe aux artefacts.

## Changer une exigence

PR de type `req(...)`, modèle d'issue « Changement d'exigence », justification (source juridique,
retour d'usage), impact sur les tests existants. Approbation de la personne référente du domaine
(tant qu'il n'y a qu'une seule personne mainteneuse : sa relecture, avec les checks CI bloquants ;
voir [branching-and-prs.md](branching-and-prs.md#protection-de-main)).
