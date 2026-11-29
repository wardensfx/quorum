# Exigences et traçabilité

## Format

Un fichier par exigence dans `docs/requirements/`, nommé d'après son identifiant :

```markdown
---
id: REQ-LEG-012
title: Plafond de procurations par mandataire
level: MUST            # MUST | SHOULD | MAY
status: accepted       # proposed | accepted | superseded
implemented: false     # passe à true quand le code et les tests sont fusionnés
source: Statuts ; Code civil art. 1984
adr: [ADR-0004]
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
3. Une exigence `MUST`, `accepted` et `implemented` doit avoir **chaque critère d'acceptation couvert**
   par au moins un test portant `REQ-XXX-NNN/ACn`. Sinon `--strict` échoue.
4. Les tests sont détectés dans `packages/**`, `features/**` et `tools/**` (fichiers de test et `.feature`).
5. La matrice de traçabilité est générée à chaque release et jointe aux artefacts.

## Changer une exigence

PR de type `req(...)`, modèle d'issue « Changement d'exigence », justification (source juridique,
retour d'usage), impact sur les tests existants. Deux approbations dont la personne référente du domaine.
