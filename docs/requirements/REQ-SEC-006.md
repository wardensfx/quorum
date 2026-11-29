---
id: REQ-SEC-006
title: Procédure de re-scellement
level: MUST
status: accepted
implemented: false
source: NF Z42-013 ; ETSI EN 319 102 (préservation)
adr: [ADR-0005]
superseded_by: null
acceptance: [AC1, AC2, AC3]
---
En cas de compromission de la clé d'ancrage, une procédure tracée qualifie les données (intègre prouvé / à confirmer), exige une double validation humaine et ajoute une couche RESEAL sans jamais effacer les anciennes empreintes.

## Critères d'acceptation

- AC1 : Les données couvertes par un ancrage antérieur à la compromission sont marquées intègres prouvées
- AC2 : Le re-scellement exige deux validations distinctes
- AC3 : Les anciennes empreintes et ancrages restent conservés et vérifiables
