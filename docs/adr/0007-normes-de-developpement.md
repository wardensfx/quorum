# ADR-0007 — TDD intégral et trunk-based development

- Statut : accepted
- Date : 2026-11-29
- Exigences liées : REQ-GOV-001

## Décision

- **TDD** obligatoire ; seuils bloquants sur les modules critiques (100 % lignes et branches, mutation ≥ 85 %).
- **Trunk-based** : `main` toujours livrable, branches de moins de 2 jours, squash avec titres
  Conventional Commits, feature flags datés, releases par tag.
- **DCO** plutôt que CLA ; signature des commits (SSH) exigée sur `main` dès qu'elle est configurée.
- La configuration d'administration du dépôt (ruleset, réglages) reste **hors dépôt**.
- Le pilotage du projet et la configuration des outils de développement vivent **hors dépôt**.

Détails : `docs/process/`.
