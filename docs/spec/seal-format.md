# Spécification — format de scellement (profil v1, brouillon)

> Statut : **brouillon**. Devient normatif avec les premiers vecteurs de test dans `test-vectors/seal/v1/`.
> Toute modification après publication impose un nouveau `profile_id` (ADR-0003).

## Notations

- `canon(x)` : JSON Canonicalization Scheme (RFC 8785), encodé en UTF-8.
- `H(x)` : SHA-256, sortie en hexadécimal minuscule.
- `‖` : concaténation d'octets.

## Profil de scellement

Un profil déclare, pour une table : `profile_id`, la liste ordonnée des colonnes scellées en clair,
la liste des colonnes sensibles (chiffrées et engagées), l'identifiant de la chaîne.

## Calculs

```
salt_n   = 16 octets aléatoires (stocké chiffré avec la DEK du membre concerné, ou de l'organisation)
commit_n = H( salt_n ‖ canon({col: valeur_en_clair, …colonnes sensibles}) )
seal_n   = H( canon({ "p": profile_id, "t": table, "r": row_id,
                      "c": {colonnes non sensibles}, "k": commit_n, "prev": seal_{n-1} }) )
seal_0   : prev = H("quorum/genesis/" ‖ chain_id)
```

## Ancrage

```
racine  = racine de Merkle (RFC 6962, arbre d'empreintes) des seal de l'intervalle
ancre   = { racine, intervalle, chaînes couvertes, Ed25519(canon(...)), jeton RFC 3161 }
```

## Points ouverts

- Représentation canonique des horodatages et des décimaux
- Inclusion des clés publiques d'ancrage et de leur révocation dans l'export
- Format d'export (archive signée) consommé par `verify-cli`
