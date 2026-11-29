---
id: REQ-SEC-001
title: Tables juridiques en ajout seul
level: MUST
status: accepted
implemented: false
source: Code civil art. 1366 (intégrité)
adr: [ADR-0002]
superseded_by: null
acceptance: [AC1, AC2]
---
Les tables à valeur juridique n'acceptent que des insertions : le rôle applicatif n'a pas les droits UPDATE et DELETE et des triggers les bloquent. Les corrections passent par des événements compensatoires.

## Critères d'acceptation

- AC1 : UPDATE et DELETE échouent sur chaque table juridique, quel que soit le rôle applicatif
- AC2 : Toute migration retirant ces protections fait échouer la CI
