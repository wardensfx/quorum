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
seal_n   = SHA-256( canon({ profile_id, table, row_id, n, colonnes non sensibles, commit_n, prev: seal_{n-1} }) )
ancre_t  = Ed25519( canon(ancre : racine de Merkle des seal, chaînes, date, clé) ) + jeton RFC 3161 d'une autorité externe
```

- Sérialisation canonique : JSON Canonicalization Scheme (RFC 8785). L'empreinte précédente est un
  champ de l'objet canonisé (et non concaténée après lui), pour qu'un seul `canon` décrive tout ce qui est scellé.
- Chaîne par réunion (et une chaîne d'organisation pour les événements hors réunion) ;
  chaîne séparée pour les bulletins secrets.
- Le scellement couvre l'**engagement**, pas le texte chiffré : la rotation des clés de chiffrement
  ne casse aucun scellement.
- Le **sel est chiffré** avec la clé de données du membre : après destruction de la clé,
  l'engagement ne permet plus de retrouver une valeur peu variée par essais.
- Ancrages à chaque clôture et périodiquement ; racine inscrite dans le PV et le compte rendu envoyé aux membres.
- Format détaillé : `docs/spec/seal-format.md` ; vecteurs : `test-vectors/`.

## Compléments du 2026-11-29

Décisions de la personne mainteneuse, sans changement de statut de cet ADR :

- **Horodatage** : l'autorité d'horodatage est appelée à travers un port remplaçable. En M0, FreeTSA ;
  une autorité qualifiée eIDAS sera retenue avant la v1.0.
- **Deux ancrages à la clôture**, dans cet ordre : l'ancrage de séance, dont la racine est inscrite au PV,
  puis l'ancrage de l'archive finale, qui couvre le PV scellé.
- **Clés d'ancrage** : une **clé racine Ed25519 conservée hors ligne**, dont la clé publique est publiée
  sur le site du projet, certifie une **clé d'ancrage en ligne** à durée de validité limitée (un an au plus),
  qui signe les ancrages automatiques. L'export contient les clés publiques, les certificats de délégation
  et les révocations. La révocation d'une clé d'ancrage suit l'ADR-0005.

```mermaid
flowchart LR
  R[Clé racine Ed25519, hors ligne] -->|certifie, 1 an max| K[Clé d'ancrage en ligne]
  K -->|signe| A1[Ancrage de séance]
  A1 -->|racine inscrite au| PV[PV]
  PV --> A2[Ancrage de l'archive finale]
  K -->|signe| A2
  T[Autorité d'horodatage, port remplaçable] -->|jeton RFC 3161| A1
  T -->|jeton RFC 3161| A2
```

## Alternatives écartées

- HMAC : voir contexte.
- Chaîne de blocs publique : coût, empreinte, complexité, sans gain probant par rapport à un horodatage RFC 3161 et à des témoins multiples.

## Conséquences

Vérification par n'importe quel tiers avec la clé publique d'ancrage. Seule la clé d'ancrage est
critique ; sa compromission relève de l'ADR-0005.
