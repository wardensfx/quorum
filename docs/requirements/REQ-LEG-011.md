---
id: REQ-LEG-011
title: Vote secret
level: MUST
status: accepted
implemented: false
source: Statuts ; recommandation CNIL n° 2019-053 sur le vote électronique
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2, AC3]
---
Lorsqu'un scrutin est secret, aucun élément stocké ne permet de relier un bulletin à un votant, y compris pour les administrateurs du système.

## Critères d'acceptation

- AC1 : La table des bulletins ne contient aucun identifiant de votant
- AC2 : Les horodatages des bulletins sont arrondis et l'ordre de stockage ne révèle pas l'ordre de vote
- AC3 : L'émargement au scrutin est enregistré séparément des bulletins
