# Spécification — format de scellement (profil v1, release candidate)

> Statut : **release candidate**. Devient normatif quand les vecteurs de `test-vectors/seal/v1/`, produits
> par deux implémentations indépendantes, concordent, et que l'ADR-0003 est accepté.
> Toute modification après publication impose un nouveau profil (ADR-0003).

Les mots **DOIT**, **NE DOIT PAS** et **PEUT** ont le sens de la RFC 2119.

## 1. Notations

- `canon(x)` : JSON Canonicalization Scheme (RFC 8785), restreint au sous-ensemble v1 du §2, encodé en UTF-8.
- `H(x)` : SHA-256 des **octets** `x`. Dans un objet JSON, une empreinte s'écrit en hexadécimal minuscule
  (64 caractères) ; dans une concaténation, on utilise toujours les 32 octets bruts, jamais le texte hexadécimal.
- `‖` : concaténation d'octets. `UTF-8(s)` : encodage UTF-8 de la chaîne `s`, sans BOM ni terminateur.
- `DS(étiquette)` = `UTF-8(étiquette) ‖ 0x00` : préfixe de séparation de domaine. Les étiquettes v1 sont
  listées au §9 ; aucune ne contient d'octet nul.

## 2. Valeurs autorisées dans `canon` (sous-ensemble v1)

`canon` **refuse** toute valeur hors de ce tableau : aucune conversion implicite, aucune normalisation
silencieuse. La normalisation se fait à la saisie, dans l'application et dans `verify-cli`.

| Type | Représentation v1 |
|---|---|
| Nom de membre d'objet | `^[a-z][a-z0-9_]{0,62}$` (ASCII : l'ordre JCS par unités UTF-16 se confond avec l'ordre des octets) |
| Chaîne | Unicode en forme normale **NFC** ; surrogates isolés interdits |
| Booléen, `null`, objet, tableau | Comme JCS |
| Entier | Nombre JSON dans [−(2⁵³−1), 2⁵³−1] |
| Nombre non entier, NaN, infini | **Interdit** |
| Décimal, montant | Chaîne `^(0\|-?[1-9][0-9]*(\.[0-9]*[1-9])?\|-?0\.[0-9]*[1-9])$` : ni exposant, ni zéro superflu, ni `"-0"` (`"12.5"`, `"0.05"`, `"-3"`) |
| Horodatage | Chaîne RFC 3339 UTC à la milliseconde, `^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$`, date valide, seconde ≤ 59 |
| Identifiant de ligne (`row`) | UUID en minuscules avec tirets ; **UUIDv4 obligatoire** dans une chaîne `ballots:` (§5) |
| Octets, empreinte, clé, signature | Hexadécimal minuscule `^([0-9a-f]{2})*$` |

Un lecteur d'export (`verify-cli`, import) **DOIT** refuser un objet JSON qui répète un nom de membre :
selon les bibliothèques, c'est la première ou la dernière valeur qui gagne.

## 3. Profil de scellement

Un profil déclare, pour une table :

- `profile_id` : `quorum.seal.v1/<table>/<version>` (ex. `quorum.seal.v1/attendance/1`), où `<table>` suit
  la règle des noms du §2 et `<version>` est un entier ≥ 1. Toute modification d'un profil publié
  (colonnes, sensibilité) impose une nouvelle `<version>` ;
- les **colonnes en clair** et les **colonnes sensibles** (chiffrées et engagées), noms selon le §2 ;
- le type de chaîne auquel appartiennent ses lignes.

Une ligne qui porte une colonne absente de son profil, ou à laquelle il manque une colonne du profil, est refusée.

**Règle RGPD.** Une colonne en clair est conservée **pour toujours**, y compris après l'effacement du membre :
elle est recopiée dans les ancres, les exports et les reçus. Une donnée personnelle **DOIT** donc être une
colonne sensible. Une colonne en clair ne contient que des données non personnelles ou un identifiant
pseudonyme (UUID de membre) dont le lien avec une identité est lui-même une colonne sensible.

## 4. Chaînes

- `chain_id` ∈ `org:<uuid>` (événements hors réunion), `meeting:<uuid>` (une chaîne par réunion),
  `ballots:<uuid>` (bulletins d'un scrutin secret). UUID en minuscules.
- Les lignes d'une chaîne ont des positions `n` consécutives à partir de 0.

## 5. Bulletins secrets (chaîne `ballots:`)

L'ordre d'une chaîne est public et vérifiable par tous : sceller les bulletins au fil de l'eau graverait
l'ordre de vote, que l'émargement au scrutin (horodaté dans la chaîne de réunion) permettrait de relier
aux votants. Règles (le détail du dispositif relève de l'ADR du vote secret) :

- les bulletins **NE DOIVENT PAS** être scellés pendant le scrutin ;
- à la clôture du scrutin, l'application vérifie que le nombre de bulletins égale le nombre d'émargements,
  **mélange** les bulletins (permutation uniforme tirée d'un CSPRNG), les scelle en un seul lot dans
  l'ordre mélangé, puis **ancre immédiatement** la chaîne ;
- `row` est un **UUIDv4** (un UUIDv7 porterait l'heure du vote à la milliseconde) ;
- un profil de bulletin n'a **aucune** colonne sensible (`commit = null`) ni colonne d'horodatage :
  le choix reste en clair pour le dépouillement, sans sel ni clé ;
- aucun reçu de bulletin (§10) n'est émis : il permettrait de prouver son vote à un tiers.
  Le membre reçoit seulement le reçu de son émargement au scrutin.

## 6. Calculs

```
salt_n   = 16 octets aléatoires (CSPRNG), nouveaux pour chaque ligne, stockés chiffrés (§11)
commit_n = hex( H( DS("quorum.commit.v1") ‖ salt_n ‖ canon({ colonne_sensible: valeur, … }) ) )
                                                                si le profil a des colonnes sensibles
commit_n = null                                                 sinon
seal_n   = hex( H( canon({ "type": "quorum.seal", "profile": profile_id, "row": row_id, "n": n,
                           "clear": { colonne_en_clair: valeur, … }, "commit": commit_n,
                           "prev": prev_n }) ) )
prev_0   = hex( H( DS("quorum.genesis.v1") ‖ UTF-8(chain_id) ) )
prev_n   = seal_{n-1}                                           pour n ≥ 1
```

- L'empreinte précédente est un membre de l'objet canonisé, jamais une concaténation après lui (ADR-0003).
- La position `n` localise précisément une suppression ou une insertion.
- Le sel a une longueur fixe : la frontière entre `salt_n` et la suite est donc sans ambiguïté.
- La table est portée par `profile_id` ; elle n'est pas répétée.

## 7. Arbre de Merkle (RFC 6962 §2.1)

```
feuille(s)   = H( 0x00 ‖ octets(s) )            s : seal_n, 32 octets bruts
nœud(g, d)   = H( 0x01 ‖ g ‖ d )
MTH([s])     = feuille(s)
MTH(D[0:n])  = nœud( MTH(D[0:k]), MTH(D[k:n]) )  k : plus grande puissance de 2 strictement inférieure à n
```

Les feuilles d'un ancrage sont ordonnées par `chain_id` (ordre des octets ASCII), puis par `n`.
Les preuves d'inclusion suivent RFC 9162 §2.1.3. L'arbre vide n'existe pas : une ancre couvre au moins une ligne.

## 8. Ancrage

```
ancre        = { "type": "quorum.anchor", "v": 1,
                 "chains": [ { "id": chain_id, "from": n_début, "to": n_fin, "last": seal_{n_fin} }, … ],
                 "root": hex(MTH(feuilles)), "key": keyid }
ancre_signée = ancre ∪ { "sig": signature(ancre) }                         (§9)
jeton        = RFC 3161, messageImprint = SHA-256( canon(ancre_signée) )
```

Règles de forme :

- `chains` est non vide, trié par `id`, sans doublon ; pour chaque entrée, `from ≤ to`.
- Pour une chaîne donnée, les ancres se suivent **sans trou ni chevauchement** : la première a `from = 0`,
  chacune des suivantes a `from` = `to` de la précédente + 1.
- Quand `from > 0`, le vérificateur contrôle que l'export contient l'ancre précédente de cette chaîne
  (celle dont `to = from − 1`) et que son `last` vaut `seal_{from−1}`, c'est-à-dire le `prev` de la ligne `from`.
- L'ancre ne porte **pas de date** : la seule date fiable est le `genTime` du jeton. Une deuxième date,
  écrite par le serveur, serait une deuxième source de vérité.
- La racine `root` ne dépend que des lignes couvertes : si l'horodatage échoue et que l'ancre est
  re-signée puis re-horodatée, la racine recopiée dans le PV reste la même.

Validité. Une ancre est **valide** si et seulement si :

1. sa forme, sa racine et ses `last` correspondent aux lignes de l'export ;
2. elle porte un jeton RFC 3161 valide (§12) sur `canon(ancre_signée)` ; **sans jeton valide, l'ancre n'est pas valide** ;
3. sa signature est valide pour la clé `key` ;
4. au `genTime` de son jeton, `key` est certifiée par la racine de l'organisation et non révoquée (§9).

Une ligne est **couverte** par une ancre valide dès que `n ≤ to` pour sa chaîne : le chaînage des empreintes
fait que `last` engage toutes les lignes précédentes. La date prouvée d'une ligne est le `genTime` de la
première ancre valide qui la couvre.

Quand ancrer :

- à la **fin de chaque scrutin** (la chaîne `ballots:` éventuelle et la chaîne de la réunion) ;
- pendant une séance, au plus toutes les 15 minutes s'il reste des lignes non ancrées : un plantage
  avant la clôture ne laisse pas la séance sans preuve ;
- à la **clôture**, deux ancrages dans cet ordre : l'**ancrage de séance**, jusqu'à l'événement de clôture,
  dont la racine est recopiée dans le PV ; puis l'**ancrage de l'archive finale**, qui couvre l'événement
  « PV scellé », porteur de l'empreinte de l'archive ;
- hors séance, périodiquement (au plus une fois par jour) si la chaîne d'organisation a de nouvelles lignes.

## 9. Signatures, clés et confiance

### Séparation de domaine

Chaque objet signé ou haché porte un membre `"type"` (`quorum.seal`, `quorum.anchor`, `quorum.trust-root`,
`quorum.key-delegation`, `quorum.key-revocation`, et plus tard `quorum.reseal`). En plus :

```
signature(o) = hex( Ed25519( clé, DS("quorum.sig.v1") ‖ canon(o) ) )      o sans son membre "sig"
keyid        = hex( H( clé publique Ed25519 brute, 32 octets ) )
```

Le préfixe empêche qu'une signature Quorum soit valide dans un autre protocole, et inversement. Ed25519ctx
serait plus propre, mais il est absent de WebCrypto et des bibliothèques courantes.

Vérification Ed25519 : RFC 8032 §5.1.7 **stricte**. Le vérificateur **DOIT** refuser `S ≥ L`, un encodage non
canonique de `A` ou de `R`, et une clé publique d'ordre faible. Toutes les bibliothèques n'ont pas ce
comportement par défaut (certaines suivent ZIP-215) ; les vecteurs incluent ces cas.

Étiquettes `DS` v1 : `quorum.commit.v1`, `quorum.genesis.v1`, `quorum.sig.v1`.

### Une racine par organisation

Chaque organisation a **sa propre clé racine** Ed25519, conservée hors ligne. Aucune clé du projet ni de
l'hébergeur n'intervient : le mainteneur n'est le tiers de confiance d'aucune instance.

```
racine       = { "type": "quorum.trust-root", "v": 1, "org": "<uuid>", "pub": hex(clé publique) }
racine_signée = racine ∪ { "sig": signature(racine) }                     (auto-signée par la racine)
```

La confiance part d'un **acte statutaire** : le `keyid` de la racine est inscrit au PV de l'AG ou du CA
qui adopte l'outil, et dans le règlement intérieur. Le vérificateur reçoit ce `keyid` en paramètre (ou le
compare à celui du PV) ; l'auto-signature prouve seulement la possession de la clé.

### Délégation et révocation

```
délégation = { "type": "quorum.key-delegation", "v": 1, "issuer": keyid_racine,
               "subject": hex(clé publique d'ancrage), "not_before": horodatage, "not_after": horodatage }
révocation = { "type": "quorum.key-revocation", "v": 1, "issuer": keyid_racine,
               "subject": keyid_ancrage, "compromised_since": horodatage }
```

Chacun est signé par la racine (`"sig"`) **et** horodaté RFC 3161 sur `canon(objet signé)`.

- `not_after − not_before` ≤ 400 jours (renouvellement à l'AG annuelle, avec de la marge).
- Une clé d'ancrage est **certifiée** au temps `t` s'il existe une délégation valide dont le jeton a un
  `genTime ≤ t` et telle que `not_before ≤ t ≤ not_after`.
- Elle est **révoquée** au temps `t` s'il existe une révocation valide avec `compromised_since ≤ t`,
  quelle que soit la date de la révocation elle-même : une compromission se découvre souvent après coup.
  Le `genTime` du jeton de révocation date la déclaration ; le vérificateur l'affiche.
- La compromission de la racine se traite par l'adoption d'une nouvelle racine par le CA ou l'AG (ADR-0005).

```mermaid
flowchart LR
  PV["PV d'adoption : keyid de la racine"] --> R["Racine de l'organisation, hors ligne"]
  R -->|"délégation horodatée, 400 j max"| K["Clé d'ancrage en ligne"]
  R -->|"révocation horodatée"| K
  K -->|signe| A["Ancre"]
  T["Autorité d'horodatage"] -->|"jeton : genTime"| A
  A -->|"validité jugée au genTime"| V["Vérificateur"]
```

## 10. Reçus des membres

Après chaque acte d'un membre (émargement, procuration, émargement au scrutin, signature), la confirmation
qui lui est envoyée contient un **reçu** : `chain_id`, `n`, `seal_n`, `profile_id`, les colonnes en clair,
et, si la ligne en a, les valeurs sensibles exactes et le sel. Chaque membre devient un témoin : une
réécriture ou une troncature de la chaîne est détectable avec un seul reçu, même avant le prochain ancrage.
Le membre détient ainsi de quoi prouver son propre engagement sans rien ressaisir, y compris après
l'effacement de ses clés côté serveur.

Pas de reçu pour un bulletin secret (§5).

## 11. Chiffrement des sels

Le sel d'une ligne est chiffré (ADR-0004) avec :

- la DEK **(membre, réunion)** pour une ligne d'un membre dans une chaîne `meeting:` ;
- la DEK **(membre, organisation)** pour une ligne d'un membre dans la chaîne `org:` (adhésion, coordonnées) ;
- la clé d'organisation pour une ligne sans membre (publication d'un RuleSet, par exemple), qui n'est
  pas effaçable individuellement et ne contient donc aucune donnée personnelle.

## 12. Horodatage RFC 3161

- `messageImprint` en SHA-256 ; `certReq` vrai, pour que le jeton embarque le certificat de l'autorité.
- Le vérificateur contrôle la signature du jeton, `ESSCertIDv2`, l'usage étendu `timeStamping` et la chaîne
  de certificats jusqu'à une autorité de confiance listée par `verify-cli`, avec les informations de
  révocation capturées dans l'export (§13).
- Le jeton est demandé immédiatement après la signature de l'ancre. En cas d'échec, l'application
  réessaie ; l'ancre reste « en attente » et ne compte pas comme preuve tant qu'elle n'a pas de jeton.
- Un profil ultérieur ajoutera le ré-horodatage des archives (type RFC 4998), avant l'expiration des
  certificats de l'autorité, le PV étant conservé sans limite.

## 13. Export

L'export n'est **pas signé** : tout ce qui compte l'est déjà par les ancres. Une signature d'archive
ajouterait une deuxième source de vérité et une clé de plus.

Conteneur : ZIP **sans compression**, entrées triées par nom, dates fixées à `1980-01-01T00:00:00`, pour
qu'un même contenu donne les mêmes octets et que l'archive s'ouvre partout. Noms de fichiers sans `:`
(le `:` d'un `chain_id` devient `-`).

```
manifest.json                       version du format, liste des fichiers et leur SHA-256
profiles/<profile_id encodé>.json
chains/<chain_id encodé>.ndjson     une ligne = l'objet du §6 en canon, plus "seal"
anchors/<numéro>.json  .tsr         ancres signées et jetons
trust/root.json                     racine auto-signée
trust/delegations/*.json  .tsr
trust/revocations/*.json  .tsr
tsa/                                chaînes de certificats et réponses OCSP ou CRL capturées à l'horodatage
LISEZMOI.txt                        comment vérifier, en une page
```

Rapport de `verify-cli` : pour chaque ligne, « couverte par l'ancre X (date) » (première ancre valide qui la
couvre) ou « non couverte » ; pour chaque ancre, sa clé, sa délégation et son éventuelle révocation.

| Avec | Le tiers vérifie |
|---|---|
| L'export et le `keyid` de la racine inscrit au PV (aucun secret) | Chaque empreinte, l'ordre et la continuité de chaque chaîne, les racines, les signatures, délégations, révocations et jetons, la couverture de chaque ligne |
| Plus le reçu d'un membre (§10) | Que la ligne du reçu figure dans la chaîne, et que son engagement correspond aux valeurs du reçu |
| Après destruction des clés de la ligne | La chaîne reste entièrement vérifiable ; sans reçu, l'engagement n'est plus relié à aucune donnée lisible, et son sel inconnu de 128 bits empêche de retrouver la valeur par essais |

La troncature de la fin d'une chaîne n'est détectable qu'au regard d'une ancre ou d'un reçu qui la couvre.

## 14. Ce que l'utilisateur voit

Aucune de ces règles ne demande d'action ni de compréhension cryptographique à un membre.

| Règle | Ce que voit un membre ou le secrétariat |
|---|---|
| Validité au `genTime`, ancres fréquentes | Rien |
| Bulletins mélangés à la clôture | Le résultat s'affiche à la clôture du scrutin, comme aujourd'hui |
| NFC, noms de colonnes, décimaux | Rien : normalisation à la saisie |
| Reçus | Un encadré « Reçu de preuve » et une pièce jointe dans l'e-mail de confirmation, à garder |
| Racine de l'organisation | À l'installation, un kit de secours imprimable (QR code) à ranger au coffre ; son empreinte est pré-remplie dans le modèle de PV d'adoption |
| Délégation annuelle | À l'AG, une étape « Renouveler la clé de preuve » : scanner le kit, la signature se fait dans le navigateur. Rappel 60 jours avant l'échéance. Kit perdu : le CA adopte une nouvelle racine, les preuves passées restent valides |
| Export | Un bouton « Télécharger l'archive de preuve » |
