# ADR-0008 — Licences

- Statut : accepted
- Date : 2026-11-29
- Exigences liées : REQ-RGPD-005

## Décision

| Contenu | Licence | Raison |
|---|---|---|
| Code | **AGPL-3.0-or-later** | Les améliorations restent libres, y compris en mode SaaS |
| Documentation | **CC BY-SA 4.0** | Réutilisation avec attribution et partage à l'identique |
| Modèles juridiques et RGPD | **CC0 1.0** | Réutilisation sans aucune contrainte par toute association |

- Conformité **REUSE** vérifiée en CI.
- **DCO** pour les contributions ; pas de CLA (pas de relicenciement possible par une seule entité).
- Dépendances : licences compatibles AGPL uniquement (vérification en CI à ajouter avec le premier `package-lock.json`).
