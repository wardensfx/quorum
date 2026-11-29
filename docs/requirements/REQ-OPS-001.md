---
id: REQ-OPS-001
title: Déploiement Docker
level: MUST
status: accepted
implemented: false
source: Choix d'hébergement
adr: [ADR-0001]
superseded_by: null
acceptance: [AC1]
---
Le produit se déploie avec docker compose (proxy TLS, application, worker, PostgreSQL, sauvegarde) et des secrets Docker.

## Critères d'acceptation

- AC1 : Une installation propre démarre avec une seule commande documentée
