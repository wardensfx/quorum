---
id: REQ-LEG-005
title: Procuration : création et signature
level: MUST
status: accepted
implemented: false
source: Code civil art. 1984 et s. (mandat) ; art. 1366-1367 (écrit et signature électroniques)
adr: [ADR-0004]
superseded_by: null
acceptance: [AC1, AC2, AC3]
---
Un membre peut donner procuration à un mandataire éligible. La procuration est signée électroniquement (signature simple renforcée : authentification par code à usage unique, horodatage, empreinte du document) et matérialisée par un PDF scellé.

## Critères d'acceptation

- AC1 : La procuration n'est valide qu'après validation du code à usage unique
- AC2 : Un PDF scellé est produit et remis au mandant et au mandataire
- AC3 : Les éléments de preuve de signature sont journalisés et scellés
