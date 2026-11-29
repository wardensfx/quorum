---
id: REQ-SEC-005
title: Gestion des clés
level: MUST
status: accepted
implemented: false
source: RGPD art. 32 ; recommandations ANSSI
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2]
---
Les clés maîtres sont fournies par des secrets Docker (jamais en variable d'environnement ni en base) ; chaque valeur chiffrée porte sa version de clé ; la rotation ne casse aucun scellement.

## Critères d'acceptation

- AC1 : Une rotation de clé de chiffrement ne modifie aucune empreinte de scellement
- AC2 : L'application refuse de démarrer si une clé est fournie par variable d'environnement
