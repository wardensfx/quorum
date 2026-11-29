---
id: REQ-RGPD-002
title: Chiffrement des données sensibles
level: MUST
status: accepted
implemented: false
source: RGPD art. 32 ; art. 9 (données sensibles)
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2]
---
Les colonnes désignées sensibles sont chiffrées au repos (AES-256-GCM, chiffrement d'enveloppe, données associées liant table, colonne, ligne et version de clé).

## Critères d'acceptation

- AC1 : Une colonne sensible n'est jamais stockée en clair
- AC2 : Un texte chiffré déplacé vers une autre ligne ou colonne est rejeté au déchiffrement
