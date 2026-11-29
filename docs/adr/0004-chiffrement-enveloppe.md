# ADR-0004 — Chiffrement d'enveloppe des colonnes sensibles

- Statut : accepted
- Date : 2026-11-29
- Exigences liées : REQ-RGPD-002, REQ-RGPD-003, REQ-SEC-005, REQ-LEG-005, REQ-LEG-011, REQ-OPS-002

## Décision

- **AES-256-GCM**, nonce aléatoire de 96 bits, données associées `table|colonne|row_id|key_version`.
- Hiérarchie : **KEK** (secret Docker) → clés d'organisation → **clés de données** (DEK) :
  une DEK par couple **(membre, réunion)** pour les données du membre, et une DEK
  **(organisation, réunion)** — la « clé de la réunion » — pour les annexes nominatives du PV
  (émargement, procurations). Le PV en clair se limite aux mentions légalement nécessaires.
  Hors réunion (chaîne `org:` : adhésion, coordonnées), une DEK **(membre, organisation)** ;
  les lignes sans membre (publication d'un RuleSet) utilisent la clé d'organisation.
- Chaque valeur chiffrée porte sa version de clé ; rotation par re-chiffrement en tâche de fond.
- **Index aveugle** (HMAC-SHA-256 avec clé dédiée) pour les recherches exactes (e-mail du lien magique).
  La clé d'index est propre à chaque organisation, dérivée de la KEK par HKDF-SHA-256 avec une
  information de contexte dédiée. L'index est stocké **hors du journal en ajout seul**, dans une table
  modifiable, et **supprimé à l'effacement du membre** : sinon, tester une adresse suffirait à savoir
  qu'une personne a été membre.
- Effacement RGPD par **destruction des DEK** : à l'échéance de conservation d'une réunion, ses DEK
  sont détruites, sans toucher aux autres réunions du membre. L'effacement est effectif au plus tard
  à l'expiration des sauvegardes qui contiennent encore ces clés ; la durée de conservation des
  sauvegardes est documentée.
- Liste des colonnes sensibles déclarée dans le profil de scellement et de chiffrement versionné.

Décisions du 2026-11-29 (granularité des DEK, clé de la réunion, index aveugle, effacement et
sauvegardes, DEK hors réunion), sans changement de statut de cet ADR.

```mermaid
flowchart TD
  KEK[KEK, secret Docker] --> ORG[Clé d'organisation, versionnée]
  KEK -. HKDF .-> IDX[Clé d'index aveugle de l'organisation]
  ORG --> DM[DEK membre, réunion]
  ORG --> DO[DEK membre, organisation : chaîne org]
  DO --> V
  ORG --> DR[DEK organisation, réunion : annexes du PV]
  DM --> V[Colonnes sensibles et sels d'engagement]
  DR --> AN[Annexes nominatives]
```

## Conséquences

Perte de la KEK = perte des données chiffrées : séquestre des clés obligatoire (REQ-OPS-002).
Compromission de la KEK : rotation, re-chiffrement, notification CNIL sous 72 h (RGPD art. 33).
