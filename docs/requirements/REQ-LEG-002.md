---
id: REQ-LEG-002
title: Réunion figée sur une version de règles
level: MUST
status: accepted
implemented: false
source: Sécurité juridique des délibérations
adr: [ADR-0002]
superseded_by: null
acceptance: [AC1, AC2]
---
Une réunion est rattachée à une version précise du RuleSet au moment de la convocation ; les calculs (quorum, majorités, plafonds) utilisent exclusivement cette version.

## Critères d'acceptation

- AC1 : La publication d'une nouvelle version de RuleSet n'affecte pas une réunion déjà convoquée
- AC2 : Le PV mentionne l'identifiant et l'empreinte de la version de règles appliquée
