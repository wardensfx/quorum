# ADR-0004 — Chiffrement d'enveloppe des colonnes sensibles

- Statut : accepted
- Date : 2026-11-29
- Exigences liées : REQ-RGPD-002, REQ-RGPD-003, REQ-SEC-005, REQ-LEG-005, REQ-LEG-011, REQ-OPS-002

## Décision

- **AES-256-GCM**, nonce aléatoire de 96 bits, données associées `table|colonne|row_id|key_version`.
- Hiérarchie : **KEK** (secret Docker) → clés d'organisation → **clé de données par membre** (DEK).
- Chaque valeur chiffrée porte sa version de clé ; rotation par re-chiffrement en tâche de fond.
- **Index aveugle** (HMAC-SHA-256 avec clé dédiée) pour les recherches exactes (e-mail du lien magique).
- Effacement RGPD par **destruction de la DEK** du membre.
- Liste des colonnes sensibles déclarée dans le profil de scellement et de chiffrement versionné.

## Conséquences

Perte de la KEK = perte des données chiffrées : séquestre des clés obligatoire (REQ-OPS-002).
Compromission de la KEK : rotation, re-chiffrement, notification CNIL sous 72 h (RGPD art. 33).
