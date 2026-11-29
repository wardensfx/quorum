---
id: REQ-GOV-001
title: Certificat d'origine des contributions (DCO)
level: MUST
status: accepted
implemented: true
source: Developer Certificate of Origin 1.1 ; ADR-0008
adr: [ADR-0007, ADR-0008]
superseded_by: null
acceptance: [AC1, AC2]
---
Chaque commit d'une contribution porte un `Signed-off-by` par lequel la personne atteste avoir le droit
de soumettre ce code sous la licence du projet. Les bots de mise à jour des dépendances en sont exemptés.

## Critères d'acceptation

- AC1 : La CI rejette un commit sans Signed-off-by
- AC2 : Un commit d'un bot de dépendances (auteur `*[bot]@users.noreply.github.com`) est exempté du Signed-off-by
