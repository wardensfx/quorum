# Vecteurs de test

Entrées et sorties attendues **figées** du scellement, de l'ancrage et du chiffrement, et exports
d'archives de chaque version publiée. Ne jamais modifier un vecteur existant : ajouter un nouveau profil.

## `seal/v1/` : profil de scellement v1

Spécification : [`docs/spec/seal-format.md`](../docs/spec/seal-format.md), §1 à §7.

| Fichier | Contenu |
|---|---|
| `canon.json` | Entrées valides et leur `canon` (texte, octets, SHA-256) : objets et tableaux vides, ordre des noms, échappements, hors BMP, NFC |
| `invalid.json` | Entrées que `canon` doit refuser : non-entiers, entiers hors ±(2⁵³−1), surrogates isolés, NFD, noms de membres hors `[a-z][a-z0-9_]{0,62}` |
| `values.json` | Représentations typées valides et invalides : décimaux (dont `"-0"`), horodatages, UUID, UUIDv4, hexadécimal |
| `commit.json` | Engagements salés, avec la préimage complète |
| `genesis.json` | `prev_0` des trois types de chaîne |
| `chains.json` | Une chaîne `meeting:` (avec colonnes sensibles), une `org:` et une `ballots:` (`commit = null`, UUIDv4) |
| `merkle.json` | Racines de 1 à 9 feuilles, preuve d'inclusion pour chaque indice, racine d'un ancrage couvrant les trois chaînes |

Deux implémentations indépendantes les produisent et les vérifient :

- `tools/vectors/gen_seal_v1.py` (Python, bibliothèque standard seule) les **génère**. Il contrôle
  d'abord l'exemple de chaîne de la RFC 8785 et les racines de référence RFC 6962 de Certificate
  Transparency, et s'arrête s'ils ne correspondent pas ;
- `tools/vectors/seal-v1.test.mjs` (Node, sans dépendance) les **recalcule** d'après la spec, avec
  un autre algorithme pour Merkle (construction par niveaux, vérification de preuve RFC 9162 §2.1.3.2).

Le package `@quorum/seal` devra passer les mêmes vecteurs.

```sh
python3 tools/vectors/gen_seal_v1.py           # régénère (sortie identique à l'octet près)
python3 tools/vectors/gen_seal_v1.py --check   # échoue si un fichier diffère (CI)
node --test tools/vectors/seal-v1.test.mjs     # seconde implémentation
```

Hors de ces vecteurs : signatures Ed25519 strictes, délégations, révocations et jetons RFC 3161
(ancrage), chiffrement. Les valeurs NaN et infinies ne s'écrivent pas en JSON : leur refus se teste
au niveau de l'API de `canon`.
