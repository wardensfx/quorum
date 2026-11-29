---
id: REQ-LEG-001
title: Règles statutaires paramétrables et versionnées
level: MUST
status: accepted
implemented: false
source: Loi du 1er juillet 1901 (liberté statutaire) ; statuts et règlement intérieur de l'organisation
adr: [ADR-0002]
superseded_by: null
acceptance: [AC1, AC2]
---
Toutes les règles de fonctionnement (quorum par convocation, majorités par type de délibération, plafond de procurations, éligibilité des mandataires, participation à distance, vote secret, durées de conservation) sont des paramètres d'un jeu de règles (RuleSet) versionné, immuable une fois publié.

## Critères d'acceptation

- AC1 : Toute modification d'un RuleSet publié crée une nouvelle version, scellée, avec auteur, date et motif
- AC2 : Un RuleSet publié ne peut être ni modifié ni supprimé
