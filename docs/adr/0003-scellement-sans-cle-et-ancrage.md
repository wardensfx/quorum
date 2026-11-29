# ADR-0003 — Scellement par ligne sans clé et ancrage signé horodaté

- Statut : proposed
- Date : 2026-11-29
- Exigences liées : REQ-SEC-002, REQ-SEC-003, REQ-SEC-004, REQ-RGPD-003

## Contexte

Une première version prévoyait un HMAC. Problème : sa vérification dépend d'un secret (perte = plus
de vérification ; compromission = falsification possible à n'importe quelle date).

## Décision

```
commit_n = SHA-256( DS("quorum.commit.v1") ‖ salt_n ‖ canon(colonnes sensibles en clair) )   salt_n chiffré (ADR-0004)
seal_n   = SHA-256( canon({ type: "quorum.seal", profile, row, n, clear, commit: commit_n, prev: seal_{n-1} }) )
ancre_t  = Ed25519( DS("quorum.sig.v1") ‖ canon(ancre : chaînes couvertes, racine de Merkle, clé) )
           + jeton RFC 3161 d'une autorité externe, dont le genTime est la seule date de l'ancre
```

- Sérialisation canonique : JSON Canonicalization Scheme (RFC 8785). L'empreinte précédente est un
  champ de l'objet canonisé (et non concaténée après lui), pour qu'un seul `canon` décrive tout ce qui est scellé.
- Chaîne par réunion (et une chaîne d'organisation pour les événements hors réunion) ;
  chaîne séparée pour les bulletins secrets, scellée en un seul lot mélangé à la clôture du scrutin.
- Le scellement couvre l'**engagement**, pas le texte chiffré : la rotation des clés de chiffrement
  ne casse aucun scellement.
- Le **sel est chiffré** avec la clé de données du membre : après destruction de la clé,
  l'engagement ne permet plus de retrouver une valeur peu variée par essais.
- Ancrages à chaque fin de scrutin, pendant la séance, à chaque clôture et périodiquement ;
  racine inscrite dans le PV et le compte rendu envoyé aux membres.
- Format détaillé : `docs/spec/seal-format.md` ; vecteurs : `test-vectors/`.

## Compléments du 2026-11-29

Décisions de la personne mainteneuse, sans changement de statut de cet ADR :

- **Horodatage** : l'autorité d'horodatage est appelée à travers un port remplaçable. En M0, FreeTSA ;
  une autorité qualifiée eIDAS sera retenue avant la v1.0.
- **Deux ancrages à la clôture**, dans cet ordre : l'ancrage de séance, dont la racine est inscrite au PV,
  puis l'ancrage de l'archive finale, qui couvre le PV scellé.
- **Clés d'ancrage** : une **clé racine Ed25519 conservée hors ligne** certifie une **clé d'ancrage en
  ligne** à durée de validité limitée (un an environ), qui signe les ancrages automatiques. L'export
  contient la racine, les délégations et les révocations. La révocation d'une clé d'ancrage suit l'ADR-0005.

## Compléments de la revue de la spécification v1 (2026-11-29)

- **Une racine par organisation**, et non une clé du projet publiée sur son site : Quorum est hébergé par
  d'autres associations, et une racine unique ferait de la personne mainteneuse le tiers de confiance de
  toutes les instances. La confiance part de l'empreinte (`keyid`) de la racine inscrite au PV de l'AG ou
  du CA qui adopte l'outil, et dans le règlement intérieur : un acte statutaire, pas un site web.
- **La validité d'une clé se juge au `genTime` du jeton RFC 3161**, seule date que le serveur n'écrit pas
  lui-même. L'ancre ne porte plus de date propre. Une ancre sans jeton valide n'est pas valide. Une clé
  d'ancrage volée ne peut donc signer que des ancres datées après le vol, que la révocation (avec sa date
  présumée de compromission) invalide.
- **Délégations et révocations** en JSON canonisé, signé par la racine et horodaté RFC 3161, et non en X.509 :
  le vérificateur n'a besoin que de JCS, SHA-256, Ed25519 et RFC 3161.
- **Séparation de domaine** : membre `type` dans chaque objet signé ou haché, préfixe `DS(…)` sur
  l'engagement, la genèse et les signatures. Ed25519ctx est écarté faute de prise en charge (WebCrypto).
- **Vote secret** : les bulletins ne sont jamais scellés au fil de l'eau (l'ordre de la chaîne révélerait
  l'ordre de vote) ; identifiants UUIDv4, choix en clair, aucun reçu de bulletin.
- **Reçus** : chaque membre reçoit `(chain_id, n, seal_n)` et son sel ; il devient un des « témoins
  multiples » qui justifient de se passer d'une chaîne de blocs.
- **Export non signé** : les ancres suffisent ; une signature d'archive serait une seconde source de vérité.

```mermaid
flowchart LR
  PV["PV d'adoption : empreinte de la racine"] --> R["Racine de l'organisation, hors ligne"]
  R -->|"délégation horodatée"| K["Clé d'ancrage en ligne"]
  K -->|signe| A1["Ancrages de scrutin et de séance"]
  A1 -->|"racine inscrite au"| PVS["PV de la séance"]
  PVS --> A2["Ancrage de l'archive finale"]
  K -->|signe| A2
  T["Autorité d'horodatage, port remplaçable"] -->|"jeton RFC 3161 : genTime"| A1
  T -->|"jeton RFC 3161 : genTime"| A2
```

## Alternatives écartées

- HMAC : voir contexte.
- Chaîne de blocs publique : coût, empreinte, complexité, sans gain probant par rapport à un horodatage RFC 3161 et à des témoins multiples.
- Une date `at` dans l'ancre, bornée par un écart maximal avec le `genTime` : une deuxième date à
  contrôler, sans rien prouver de plus que le jeton.
- Certificats X.509 pour la délégation : toute la complexité ASN.1 pour un seul usage.
- Clé racine unique du projet : voir les compléments ci-dessus.

## Conséquences

Vérification par n'importe quel tiers avec l'export et l'empreinte de la racine inscrite au PV, sans
aucun secret. La clé d'ancrage en ligne est la seule clé exposée ; sa compromission relève de l'ADR-0005,
et sa portée est bornée par les jetons d'horodatage, les reçus des membres et les racines recopiées au PV.
L'hébergeur d'une instance détient la clé d'ancrage en ligne de chaque organisation hébergée : il pourrait
signer des ancres pour la période en cours, mais ni les antidater, ni contredire un reçu ou un PV.
