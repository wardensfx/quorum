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

## Vérifier la traçabilité des exigences

```sh
node tools/traceability/check.mjs          # rapport
node tools/traceability/check.mjs --strict # échoue si une exigence implémentée n'est plus couverte
node --test 'tools/**/*.test.mjs'                         # tests de l'outil lui-même
```
