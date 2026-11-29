# ADR-0005 — Procédure de re-scellement

- Statut : proposed
- Date : 2026-11-29
- Exigences liées : REQ-SEC-006

## Contexte

Le re-scellement est admis s'il s'**ajoute** sans remplacer (Code civil art. 1366 : intégrité dans la
durée ; NF Z42-013 et ETSI EN 319 102 : migrations et ré-horodatage tracés). Il n'atteste que l'état
à sa date ; l'intégrité passée repose sur les ancrages antérieurs à l'incident.

## Décision

1. Déclaration d'incident scellée (détection, date présumée de compromission).
2. Qualification automatique : « intègre prouvé » si couvert par un ancrage antérieur ;
   « à confirmer » sinon, rapprochement avec PDF scellés, e-mails et sauvegardes immuables.
3. Double validation humaine et décision du CA consignée ; constat d'un commissaire de justice possible.
4. Événement `RESEAL` signé par la nouvelle clé, horodaté, référençant l'ancienne racine et le rapport ;
   anciennes empreintes conservées.
5. Information des membres, nouvelle délégation de clé, révocation datée et horodatée de l'ancienne.

## Révocation d'une clé d'ancrage (complément du 2026-11-29)

La clé racine hors ligne de l'organisation (ADR-0003) signe une révocation de la clé d'ancrage en
ligne compromise, avec sa date présumée de compromission (`compromised_since`), horodatée RFC 3161,
envoyée aux membres et incluse dans les exports suivants (format : `docs/spec/seal-format.md` §9).
Une nouvelle clé d'ancrage est certifiée. Les ancrages dont le `genTime` précède la date présumée de
compromission restent valides ; les suivants relèvent de la qualification « à confirmer » ci-dessus.
La compromission ou la perte de la clé racine impose l'adoption d'une nouvelle racine par le CA ou l'AG,
dont l'empreinte est inscrite au PV ; une compromission impose en plus un re-scellement complet.

## Conséquences

Plus les racines sont recopiées hors du système (PV, comptes rendus), plus la zone « à confirmer » est courte.
