---
id: REQ-LEG-009
title: Quorum en temps réel
level: MUST
status: accepted
implemented: false
source: Statuts
adr: [ADR-0002]
superseded_by: null
acceptance: [AC1, AC2]
---
Le quorum est calculé en continu selon le RuleSet, en tenant compte des présents, des représentés et des pondérations, et recalculé pour chaque délibération.

## Critères d'acceptation

- AC1 : Le quorum affiché correspond au calcul du RuleSet figé
- AC2 : L'état du quorum au moment de chaque délibération est scellé avec celle-ci
