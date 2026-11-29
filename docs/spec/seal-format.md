# Spécification — format de scellement (profil v1, brouillon)

> Statut : **brouillon**. Devient normatif avec les premiers vecteurs de test dans `test-vectors/seal/v1/`.
> Toute modification après publication impose un nouveau `profile_id` (ADR-0003).

## Notations

- `canon(x)` : JSON Canonicalization Scheme (RFC 8785) restreint au sous-ensemble v1 ci-dessous, encodé en UTF-8.
- `H(x)` : SHA-256 des **octets** `x`. Dans un objet JSON, une empreinte s'écrit en hexadécimal minuscule
  (64 caractères) ; dans une concaténation, on utilise toujours les 32 octets bruts, jamais le texte hexadécimal.
- `‖` : concaténation d'octets. `UTF-8(s)` : encodage UTF-8 de la chaîne `s`, sans BOM ni terminateur.

## Valeurs autorisées dans `canon` (sous-ensemble v1)

JCS sérialise les nombres comme ECMAScript, ce qui est sûr pour les entiers mais ambigu pour les décimaux.
Le profil v1 restreint donc les valeurs :

| Type | Représentation v1 |
|---|---|
| Chaîne, booléen, `null`, objet, tableau | Comme JCS ; clés triées par unités UTF-16 ; surrogates isolés interdits |
| Entier | Nombre JSON dans [−(2⁵³−1), 2⁵³−1] |
| Nombre non entier, NaN, infini | **Interdit** : refusé par `canon` |
| Décimal, montant | Chaîne canonique : `-?(0|[1-9][0-9]*)(\.[0-9]*[1-9])?`, sans exposant ni zéro superflu (`"12.5"`, `"0.05"`, `"3"`) |
| Horodatage | Chaîne RFC 3339 en UTC à la milliseconde : `"2026-11-29T17:00:00.000Z"` |
| Identifiant de ligne (`row_id`) | UUID en chaîne minuscule avec tirets (`"0193a1b2-…"`) |
| Octets | Hexadécimal minuscule |

Une valeur hors de ce tableau est refusée : aucune conversion implicite.

## Profil de scellement

Un profil déclare, pour une table :

- `profile_id` : `quorum.seal.v1/<table>/<version>` (ex. `quorum.seal.v1/attendance/1`). Toute modification
  d'un profil publié (colonnes, ordre, sensibilité) impose une nouvelle `<version>` ;
- les colonnes scellées en clair et les colonnes sensibles (chiffrées et engagées) ;
- la chaîne à laquelle appartient chaque ligne.

Une ligne qui porte une colonne absente de son profil, ou à laquelle il manque une colonne du profil, est refusée.

## Chaînes

- `chain_id` ∈ `org:<uuid>` (événements hors réunion), `meeting:<uuid>` (une chaîne par réunion),
  `ballots:<uuid>` (bulletins d'un scrutin secret, voir l'ADR du vote secret). UUID en minuscules.
- Les lignes d'une chaîne ont des positions `n` consécutives à partir de 0.

## Calculs

```
salt_n   = 16 octets aléatoires (CSPRNG), stockés chiffrés (ADR-0004)
commit_n = H( salt_n ‖ canon({ colonne_sensible: valeur, … }) )          si le profil a des colonnes sensibles
commit_n = null                                                          sinon
seal_n   = H( canon({ "p": profile_id, "t": table, "r": row_id, "n": n,
                      "c": { colonne_en_clair: valeur, … }, "k": commit_n, "prev": prev_n }) )
prev_0   = hex( H( UTF-8("quorum/genesis/") ‖ UTF-8(chain_id) ) )
prev_n   = seal_{n-1}                                                    pour n ≥ 1
```

L'empreinte précédente est un champ de l'objet canonisé, et non une concaténation après lui (ADR-0003).
La position `n` permet de localiser précisément une suppression ou une insertion.

## Arbre de Merkle (RFC 6962 §2.1)

```
feuille(s)   = H( 0x00 ‖ octets(s) )            s : seal_n, 32 octets bruts
nœud(g, d)   = H( 0x01 ‖ g ‖ d )
MTH([])      = H( "" )
MTH([s])     = feuille(s)
MTH(D[0:n])  = nœud( MTH(D[0:k]), MTH(D[k:n]) )  k : plus grande puissance de 2 strictement inférieure à n
```

Les feuilles d'un ancrage sont ordonnées par `chain_id` (ordre des unités UTF-16), puis par `n`.
Les preuves d'inclusion suivent RFC 9162 §2.1.3.

## Ancrage

```
ancre       = { "v": 1,
                "chains": [ { "id": chain_id, "from": n_début, "to": n_fin, "last": seal_{n_fin} }, … ],
                "root": hex(MTH(feuilles)), "at": horodatage, "key": hex(H(clé publique Ed25519 brute)) }
ancre_signée = ancre ∪ { "sig": hex( Ed25519( canon(ancre) ) ) }
jeton        = RFC 3161, messageImprint = SHA-256( canon(ancre_signée) )
```

- **Clés** (ADR-0003) : une clé racine Ed25519 hors ligne certifie une clé d'ancrage en ligne à durée
  limitée. Un ancrage n'est valide que si sa clé était certifiée et non révoquée à la date `at`.
- **Clôture d'une réunion** : deux ancrages, dans cet ordre. D'abord l'**ancrage de séance**, qui couvre la
  chaîne de la réunion jusqu'à l'événement de clôture ; sa racine est recopiée dans le PV. Puis l'**ancrage de
  l'archive finale**, qui couvre l'événement « PV scellé », porteur de l'empreinte de l'archive.
- Des ancrages périodiques couvrent aussi la chaîne d'organisation.

## Ce que contient l'export et ce qu'un tiers vérifie

L'export contient, pour chaque chaîne : les lignes (colonnes en clair, engagements, empreintes, positions,
`profile_id`), les profils, les ancres signées et leurs jetons, les clés publiques, les certificats de
délégation et les révocations.

| Avec | Le tiers vérifie |
|---|---|
| L'export seul (aucun secret) | Chaque empreinte, l'ordre et la continuité de chaque chaîne, les racines, les signatures, les délégations de clé, les jetons d'horodatage |
| Plus le sel et la valeur en clair d'une ligne (produits par le membre ou sur réquisition) | Que l'engagement correspond bien à cette valeur |
| Après destruction des clés de la ligne | La chaîne reste entièrement vérifiable ; l'engagement n'est plus relié à aucune donnée lisible, et son sel inconnu de 128 bits empêche de retrouver la valeur par essais |

La troncature de la fin d'une chaîne n'est détectable qu'au regard d'un ancrage qui la couvre.

## Points ouverts

- Format d'export (archive signée) consommé par `verify-cli`
- Format du certificat de délégation de la clé d'ancrage et des révocations
