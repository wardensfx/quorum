# Gouvernance

## Rôles

| Rôle | Responsabilités | Droits |
|---|---|---|
| **Mainteneur·euse** | Vision, priorisation, releases, sécurité | Fusion, administration du dépôt |
| **Référent·e juridique** | Exigences LEG et RGPD, veille réglementaire | Approbation obligatoire sur `docs/requirements/` LEG/RGPD |
| **Référent·e crypto & preuve** | Scellement, chiffrement, spécification, vecteurs de test | Approbation obligatoire sur `packages/seal`, `packages/crypto`, `docs/spec`, `test-vectors` |
| **Référent·e UX** | Parcours, accessibilité, budgets d'interaction | Approbation sur `features/` UX et `packages/web` |
| **Contributeur·rice** | Issues, PR | — |
| **Agent IA** | Exécute des tâches cadrées, selon CONTRIBUTING.md | Ouvre des PR ; **ne fusionne ni n'approuve jamais** |

Une même personne peut cumuler des rôles, mais **jamais auteur·e et seul·e approbateur·rice** d'une même PR.

## Décisions

- Choix techniques structurants : **ADR** (`docs/adr/`), proposés par PR, acceptés par une personne mainteneuse et le ou la référent·e du domaine.
- Gros changements ou changements de périmètre : **RFC** (`docs/rfcs/`), commentaires ouverts au moins 7 jours.
- Exigences : voir [docs/process/requirements.md](docs/process/requirements.md).

## Code de conduite

Signalements à l'adresse indiquée dans `SECURITY.md` (même canal confidentiel), traités par deux mainteneur·euses.
