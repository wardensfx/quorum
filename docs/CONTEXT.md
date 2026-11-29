# Contexte du projet

Ce document résume **tout ce qui a été analysé et décidé** avant le démarrage du code. Toute personne
ou tout agent qui reprend le projet le lit en premier, avec `CONTRIBUTING.md`. Ce qui est marqué
**décidé** ne se rediscute pas sans demande explicite de la personne mainteneuse.

## 1. Le problème

Une association (conseil d'administration, assemblées générales) gère aujourd'hui sur papier :

- les **procurations** des membres absents : il faut aller chercher chaque signature ;
- l'**émargement** des membres présents **à distance** : faute de signature, ils sont comptés absents,
  ou il faut collecter leur signature après coup.

Les solutions commerciales sont jugées trop chères. Objectif : un outil **élégant, pratique, open source**,
réutilisable par d'autres associations, qui s'adosse aux outils de visio et de présentation existants,
**le plus générique possible**.

**Mot d'ordre : l'UX doit être impeccable.**

## 2. Analyse réglementaire (droit français)

### Droit associatif

- La loi du 1er juillet 1901 ne fixe pas les modalités des AG et des CA : **les statuts et le règlement
  intérieur décident**. Participation à distance, procuration électronique et vote électronique ne sont
  sûrs que s'ils sont **prévus par les statuts**.
- Le régime dérogatoire COVID (ordonnance 2020-321, prolongée par la loi 2022-46) a **pris fin en 2022**.
  La loi n° 2024-344 du 15 avril 2024 (engagement bénévole) ne traite pas des AG dématérialisées.
- **Procuration** = mandat (Code civil art. 1984 et s.) ; forme, plafond de pouvoirs et éligibilité du
  mandataire relèvent des statuts.
- **Feuille de présence** : non imposée par la loi (sauf statuts ou structures particulières) ; c'est la
  **preuve du quorum**. Une présence à distance **authentifiée et horodatée** suffit si les statuts
  admettent la participation à distance : **pas besoin de signature pour les présents à distance**.
- Même en hybride, la réunion a un **lieu de rattachement** physique.
- **Vote secret** souvent exigé par les statuts pour les élections de personnes : le dispositif doit
  séparer l'identité du bulletin.
- **PV** signé par les personnes désignées par les statuts ; la signature électronique est admise.
- Une délibération se prouve **par tous moyens** ; la perte d'un scellement n'invalide pas une décision,
  elle affaiblit la preuve.

Clause statutaire type proposée (à faire adopter en AGE, selon les règles actuelles) :

> « Les membres peuvent participer aux assemblées générales et aux réunions du conseil d'administration
> par tout moyen de communication électronique permettant leur identification et leur participation
> effective. Ils sont alors réputés présents pour le calcul du quorum et de la majorité. Tout membre
> peut se faire représenter par un autre membre au moyen d'un pouvoir, établi sur papier ou par voie
> électronique ; un même membre ne peut détenir plus de N pouvoirs. Les votes peuvent être exprimés par
> voie électronique ; lorsque le scrutin est secret, le dispositif garantit la confidentialité du vote.
> Les modalités techniques sont précisées par le règlement intérieur. »

### Signature électronique

- Code civil art. 1366-1367 ; règlement eIDAS (UE 910/2014, révisé par 2024/1183).
- **Signature simple renforcée** (code à usage unique, horodatage, empreinte, PDF scellé, piste d'audit) :
  **suffisante** pour procurations, émargement et PV. Signature qualifiée inutile et nuisible à l'UX.
- Perspective : portefeuilles d'identité européens (EUDI Wallet, France Identité) vers 2026-2027,
  à prévoir comme option d'authentification sans en dépendre.

### RGPD

- Base légale : exécution du contrat d'adhésion et intérêt légitime.
- Minimisation : identité, contact, qualité de membre, droits de vote. **Ni biométrie, ni enregistrement
  audio/vidéo.**
- Associations politiques, syndicales ou religieuses : l'appartenance est une **donnée sensible** (art. 9).
- Conservation : environ **5 ans** pour procurations et émargement (prescription, Code civil art. 2224),
  puis purge ; PV conservé sans limite.
- Vote électronique : **recommandation CNIL n° 2019-053** (une AG associative relève en général du niveau 1).
- Hébergement UE, contrat de sous-traitance (art. 28), registre (art. 30), mentions (art. 13),
  sécurité (art. 32), notification de violation sous 72 h (art. 33).
- Accessibilité visée : **RGAA niveau AA**.

## 3. Outils open source existants

| Outil | Apport | Limite |
|---|---|---|
| OpenSlides (MIT) | Assemblées, présence, délégation de vote, pondération | Lourd, UX de congrès, pas de procuration signée |
| Belenios (Inria, AGPL) | Vote secret vérifiable | Uniquement le vote |
| Documenso, DocuSeal, OpenSign (AGPL) | Signature électronique simple | Aucune logique d'AG |
| LibreSign (Nextcloud) | Signature dans Nextcloud | Idem |
| Decidim, Loomio | Décision collective | Peu adaptés à une séance en direct avec quorum |
| Jitsi, BigBlueButton, Visio (DINUM) | Visio | Présence sans valeur de preuve |

**Conclusion : aucun outil ne couvre le parcours complet avec une bonne UX → développement sur mesure.**
Belenios reste une option d'intégration pour le vote secret.

## 4. Le produit

### Principes d'UX (décidés)

1. Zéro compte, zéro mot de passe : **lien personnel** par réunion, code à usage unique pour les actes juridiques.
2. Chaque action principale en **moins de 30 secondes** sur mobile.
3. **Indépendant des outils** : QR codes et liens courts fonctionnent avec n'importe quelle visio ou
   présentation ; les intégrations natives sont des bonus.
4. **Les règles des statuts sont appliquées par l'outil**, pas par la vigilance humaine.

### Parcours

- **Convocation** : e-mail avec lien personnel → « Je viens » / « Je serai à distance » / « Je donne procuration ».
- **Procuration** : choix du mandataire (plafond et éligibilité vérifiés), consignes de vote facultatives,
  signature + code à usage unique, PDF scellé, acceptation par le mandataire, révocable jusqu'à
  l'ouverture, suspendue si le mandant émarge (selon les règles).
- **Émargement** : en salle par QR code (secours : tablette d'accueil avec recherche et signature au doigt) ;
  à distance par lien posté dans le chat de la visio ; validation de la liste par la présidence ;
  arrivées et départs tracés.
- **Quorum en direct**, pondéré par les procurations, recalculé à chaque délibération, vue projetable.
- **Votes** nominatifs pondérés (liste des votants figée et scellée à l'ouverture) ou secrets.
- **Clôture** : PV pré-rempli + émargement + procurations en annexe → signature électronique des
  signataires statutaires → archive scellée et horodatée.

### Hors périmètre (décidé)

- **Votes créés à la volée en cours de séance** : écartés. Les scrutins portent sur l'ordre du jour figé
  à la convocation.

## 5. Exigences transverses posées par la personne mainteneuse (décidé)

- **Tout est paramétrable, historisé et scellé**, comme toute action à valeur juridique. Toutes les
  questions de paramétrage (quorum, majorités, plafond de procurations, vote secret, durées de
  conservation…) deviennent des paramètres d'un **RuleSet versionné**.
- **Les données sensibles sont au minimum chiffrées.** Double mécanisme sur les tables concernées :
  scellement par ligne (sel, N colonnes) **et** chiffrement des colonnes choisies.
- **Hébergement : Docker** (docker compose) pour l'instant.
- **Ne sont pas versionnés dans ce dépôt** : la configuration d'administration (ruleset, réglages),
  la configuration des outils et agents de développement (règles, skills), ni le pilotage du projet
  (feuille de route, rituels, indicateurs). Ils vivent dans un dépôt privé de la personne mainteneuse.

## 6. Architecture

Voir les ADR dans `docs/adr/`. Résumé :

- **Monolithe modulaire TypeScript**, PostgreSQL, docker compose (`caddy`, `app`, `worker`, `postgres`, `backup`),
  secrets Docker. Framework web **SvelteKit** — ADR-0009 `accepted`.
- **Tables juridiques en ajout seul** (privilèges SQL + triggers), corrections par événements
  compensatoires ; **RuleSet versionné immuable**, réunion figée sur une version à la convocation — ADR-0002.
- **Scellement** (ADR-0003, `proposed` ; format exact : `docs/spec/seal-format.md`, qui fait foi) :
  ```
  commit_n = SHA-256( DS("quorum.commit.v1") ‖ salt_n ‖ canon(colonnes sensibles) )   salt_n chiffré (ADR-0004)
  seal_n   = SHA-256( canon({ type: "quorum.seal", profile, row, n, clear, commit, prev: seal_{n-1} }) )
  ancre    = Ed25519( DS("quorum.sig.v1") ‖ canon(chaînes, racine de Merkle, clé) ) + jeton RFC 3161
  ```
  L'empreinte précédente est un **champ** de l'objet canonisé, jamais concaténée après lui. La validité
  d'une ancre se juge au `genTime` de son jeton ; sans jeton, pas de preuve. **Une racine Ed25519 par
  organisation**, hors ligne, dont l'empreinte est inscrite au PV d'adoption de l'outil ; elle délègue
  une clé d'ancrage en ligne (JSON signé et horodaté, renouvelé à l'AG). Ancrages à chaque fin de scrutin,
  pendant la séance, à la clôture (séance puis archive finale) ; racine inscrite au PV. Chaque membre
  reçoit un reçu (`chain_id`, `n`, `seal_n`, sel). Export non signé. Toute donnée personnelle est une
  colonne sensible : une colonne en clair est gardée pour toujours.
  Historique de la décision : un HMAC a d'abord été envisagé puis **écarté** (vérification dépendante
  d'un secret, falsification possible si compromis). Sceller l'engagement plutôt que le texte chiffré
  permet la rotation des clés sans re-scellement ; chiffrer le sel empêche de retrouver une valeur par
  essais après effacement.
- **Chiffrement d'enveloppe** (ADR-0004) : AES-256-GCM, données associées `table|colonne|row_id|key_version`,
  KEK → clés d'organisation → **clés par (membre, réunion)** et (membre, organisation), index aveugle
  pour les recherches, **effacement RGPD par destruction de clé**, séquestre des clés obligatoire.
- **Re-scellement** (ADR-0005, `proposed`) : légal s'il **s'ajoute sans remplacer** ; procédure tracée
  (qualification « intègre prouvé » / « à confirmer », double validation, événement `RESEAL`, anciennes
  empreintes conservées). Les racines d'ancrage sont recopiées hors système (PV, comptes rendus) pour
  réduire la zone « à confirmer ».
- **Vote secret** : bulletins dans une table sans identifiant de votant, émargement au scrutin enregistré
  ailleurs ; à la clôture du scrutin, bulletins mélangés, scellés en un lot dans une chaîne séparée
  (identifiants UUIDv4, aucun horodatage individuel, aucun reçu de bulletin) et ancrés aussitôt.
- **Vérificateur indépendant** `verify-cli`, publié séparément.

## 7. Organisation du projet (décidé)

- Exigences, ADR, spécification et tests **dans le même dépôt** ; contrôle de traçabilité bloquant (ADR-0006).
- **TDD intégral** et **trunk-based development** (ADR-0007, `docs/process/`).
- Licences : AGPL-3.0-or-later (code), CC BY-SA 4.0 (docs), CC0 (modèles juridiques) ; REUSE ; DCO (ADR-0008).
- Une seule personne mainteneuse pour l'instant : 0 approbation requise, checks CI bloquants.
