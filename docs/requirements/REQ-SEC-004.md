---
id: REQ-SEC-004
title: Vérification indépendante
level: MUST
status: accepted
implemented: false
source: Principe de preuve vérifiable par un tiers
adr: [ADR-0003]
superseded_by: null
acceptance: [AC1, AC2]
---
Un vérificateur autonome (CLI publiée séparément) rejoue la chaîne, les ancrages et les signatures à partir d'un export, sans accès à l'application.

## Critères d'acceptation

- AC1 : Le vérificateur valide un export intègre et identifie précisément toute altération
- AC2 : Les exports de toutes les versions publiées restent vérifiables par le vérificateur courant
