---
id: REQ-RGPD-003
title: Conservation et effacement par destruction de clé
level: MUST
status: accepted
implemented: false
source: RGPD art. 5.1.e et art. 17 ; Code civil art. 2224
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2, AC3]
---
Les durées de conservation sont paramétrées dans le RuleSet. À échéance, la clé de données du membre est détruite : ses données sensibles deviennent irrécupérables tandis que la chaîne de scellement reste vérifiable.

## Critères d'acceptation

- AC1 : Après destruction de clé, les données sensibles du membre sont indéchiffrables
- AC2 : Après destruction de clé, la chaîne de scellement est toujours vérifiable
- AC3 : Le sel et l'engagement ne permettent pas de retrouver une valeur par essais après destruction
