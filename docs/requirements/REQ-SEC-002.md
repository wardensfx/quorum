---
id: REQ-SEC-002
title: Scellement par ligne chaîné et sans clé
level: MUST
status: accepted
implemented: false
source: Code civil art. 1366 ; NF Z42-013
adr: [ADR-0003]
superseded_by: null
acceptance: [AC1, AC2, AC3]
---
Chaque ligne juridique porte une empreinte SHA-256 calculée sur une sérialisation canonique d'un profil de colonnes versionné, incluant un engagement salé sur les colonnes sensibles et l'empreinte précédente de la chaîne.

## Critères d'acceptation

- AC1 : Toute altération d'une colonne scellée, de l'ordre ou d'une ligne est détectée
- AC2 : La vérification ne nécessite aucun secret
- AC3 : Le profil de scellement de chaque ligne est identifié et versionné
