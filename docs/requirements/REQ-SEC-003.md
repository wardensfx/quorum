---
id: REQ-SEC-003
title: Ancrage signé et horodaté
level: MUST
status: accepted
implemented: false
source: eIDAS (horodatage électronique) ; RFC 3161
adr: [ADR-0003]
superseded_by: null
acceptance: [AC1, AC2]
---
Une racine de Merkle des empreintes est calculée périodiquement et à chaque clôture, signée (Ed25519) et horodatée par une autorité d'horodatage externe ; la racine figure dans le PV.

## Critères d'acceptation

- AC1 : Chaque clôture de réunion produit un ancrage signé et horodaté
- AC2 : La racine d'ancrage est inscrite dans le PV et dans le compte rendu envoyé aux membres
