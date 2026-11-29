# Releases

- Versionnement **SemVer**. Toute rupture du format de scellement ou d'export est une version **majeure**
  et exige un nouveau `profile_id` (les anciens restent vérifiables à vie).
- Chaque PR visible pour les utilisateurs ajoute un **changeset** ; le CHANGELOG est généré.
- Release = tag signé sur `main` → CI : build d'images Docker **reproductibles**, SBOM (CycloneDX),
  signature **cosign**, provenance SLSA, matrice de traçabilité jointe.
- Les notes de version listent les exigences ajoutées, modifiées ou remplacées.
- Avant chaque release : `test-vectors/` revérifiés, exports d'archives de **toutes** les versions
  passées revérifiés par le vérificateur courant, revue des feature flags échus.
