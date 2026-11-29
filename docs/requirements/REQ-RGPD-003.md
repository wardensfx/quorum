---
id: REQ-RGPD-003
title: Conservation et effacement par destruction de clé
level: MUST
status: accepted
implemented: false
source: RGPD art. 5.1.e et art. 17 ; Code civil art. 2224
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2, AC3, AC4]
---
Les durées de conservation sont paramétrées dans le RuleSet. Les clés de données sont propres à chaque couple (membre, réunion) ; à l'échéance de conservation d'une réunion, ses clés sont détruites : les données sensibles correspondantes deviennent irrécupérables tandis que la chaîne de scellement reste vérifiable (décision du 2026-11-29). L'effacement est effectif au plus tard à l'expiration des sauvegardes qui contiennent encore ces clés ; la durée de conservation des sauvegardes est documentée.

## Critères d'acceptation

- AC1 : Après destruction de clé, les données sensibles du membre sont indéchiffrables
- AC2 : Après destruction de clé, la chaîne de scellement est toujours vérifiable
- AC3 : Le sel et l'engagement ne permettent pas de retrouver une valeur par essais après destruction
- AC4 : La destruction des clés d'une réunion laisse lisibles les données du même membre pour les autres réunions
