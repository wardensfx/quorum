# Politique de sécurité

Quorum produit des **preuves** (procurations, émargements, votes, PV). Une faille peut avoir des
conséquences juridiques pour les associations utilisatrices.

## Signaler une vulnérabilité

**Ne pas ouvrir d'issue publique.** Utilisez les *GitHub Security Advisories* du dépôt
(onglet Security → Report a vulnerability). Accusé de réception sous 72 h, évaluation sous 7 jours.

## Périmètre prioritaire

- Contournement du principe d'ajout seul ou de la chaîne de scellement
- Lien possible entre un votant et un bulletin secret
- Accès aux colonnes chiffrées ou fuite de clés
- Usurpation d'un lien personnel (lien magique), d'une procuration ou d'un émargement

## Versions supportées

La dernière version mineure. Les correctifs de sécurité sont publiés depuis `main` (voir docs/process/releases.md).

## Incidents de clés

Procédure de re-scellement : [ADR-0005](docs/adr/0005-re-scellement.md).
