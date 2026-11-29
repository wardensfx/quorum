# ADR-0006 — Exigences versionnées dans le dépôt et traçabilité vérifiée en CI

- Statut : accepted
- Date : 2026-11-29
- Exigences liées : toutes

## Décision

- Exigences, ADR, spécification et tests dans **le même dépôt** : une PR change atomiquement exigence, code et tests.
- Un fichier par exigence, identifiant stable, jamais supprimée (`superseded`).
- Contrôle de traçabilité bloquant (`tools/traceability/check.mjs --strict`) ; bascule `implemented`
  true → false interdite ; matrice jointe aux releases.
- La configuration d'une instance (RuleSets réels, surcharges compose) vit dans un **dépôt privé séparé**.

## Alternatives écartées

- Dépôt d'exigences séparé : dérive inévitable entre versions du code et des exigences.
- Outil de gestion des exigences externe : non versionné avec le code, inaccessible aux agents.
