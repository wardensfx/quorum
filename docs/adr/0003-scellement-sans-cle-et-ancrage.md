# ADR-0003 — Scellement par ligne sans clé et ancrage signé horodaté

- Statut : proposed
- Date : 2026-11-29
- Exigences liées : REQ-SEC-002, REQ-SEC-003, REQ-SEC-004, REQ-RGPD-003

## Contexte

Une première version prévoyait un HMAC. Problème : sa vérification dépend d'un secret (perte = plus
de vérification ; compromission = falsification possible à n'importe quelle date).

## Décision

```
commit_n = SHA-256( salt_n ‖ canon(colonnes sensibles en clair) )         salt_n chiffré par la clé du membre
seal_n   = SHA-256( canon(profile_id, table, row_id, colonnes non sensibles, commit_n) ‖ seal_{n-1} )
ancre_t  = Ed25519( racine de Merkle des seal ) + jeton RFC 3161 d'une autorité externe
```

- Sérialisation canonique : JSON Canonicalization Scheme (RFC 8785).
- Chaîne par réunion (et une chaîne d'organisation pour les événements hors réunion) ;
  chaîne séparée pour les bulletins secrets.
- Le scellement couvre l'**engagement**, pas le texte chiffré : la rotation des clés de chiffrement
  ne casse aucun scellement.
- Le **sel est chiffré** avec la clé de données du membre : après destruction de la clé,
  l'engagement ne permet plus de retrouver une valeur peu variée par essais.
- Ancrages à chaque clôture et périodiquement ; racine inscrite dans le PV et le compte rendu envoyé aux membres.
- Format détaillé : `docs/spec/seal-format.md` ; vecteurs : `test-vectors/`.

## Alternatives écartées

- HMAC : voir contexte.
- Chaîne de blocs publique : coût, empreinte, complexité, sans gain probant par rapport à un horodatage RFC 3161 et à des témoins multiples.

## Conséquences

Vérification par n'importe quel tiers avec la clé publique d'ancrage. Seule la clé d'ancrage est
critique ; sa compromission relève de l'ADR-0005.
