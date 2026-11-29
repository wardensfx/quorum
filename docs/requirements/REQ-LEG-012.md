---
id: REQ-LEG-012
title: Procès-verbal et signature
level: MUST
status: accepted
implemented: false
source: Statuts (signataires du PV) ; Code civil art. 1367
adr: [ADR-0003, ADR-0004]
superseded_by: null
acceptance: [AC1, AC2, AC3, AC4]
---
Le système produit un projet de PV (présents, représentés, quorum, délibérations, résultats, version de règles, racine d'ancrage), signé électroniquement par les signataires statutaires, puis archivé scellé avec ses annexes (émargement, procurations). Le PV en clair se limite aux mentions légalement nécessaires ; les annexes nominatives sont chiffrées avec la clé de la réunion (décision du 2026-11-29).

## Critères d'acceptation

- AC1 : Le PV généré contient toutes les mentions listées
- AC2 : Le PV n'est définitif qu'après signature de tous les signataires statutaires
- AC3 : L'archive finale est scellée et horodatée par une autorité externe
- AC4 : Les annexes nominatives (émargement, procurations) ne sont jamais stockées en clair
