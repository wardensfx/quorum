---
id: REQ-OPS-002
title: Sauvegardes chiffrées et séquestre des clés
level: MUST
status: accepted
implemented: false
source: RGPD art. 32
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2]
---
Les sauvegardes de données sont chiffrées et externalisées ; la sauvegarde des clés est séparée et documentée (partage entre plusieurs personnes).

## Critères d'acceptation

- AC1 : Une restauration complète depuis sauvegarde est testée en CI
- AC2 : La documentation décrit la procédure de séquestre et de restauration des clés
