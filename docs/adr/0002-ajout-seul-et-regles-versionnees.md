# ADR-0002 — Tables juridiques en ajout seul et règles versionnées

- Statut : accepted
- Date : 2026-11-29
- Exigences liées : REQ-LEG-001, REQ-LEG-002, REQ-LEG-006, REQ-LEG-009, REQ-SEC-001

## Contexte

Toute action à valeur juridique doit être paramétrable, historisée et scellée. Les statuts varient
d'une association à l'autre et évoluent dans le temps.

## Décision

- Les actions juridiques sont des **événements** insérés dans des tables en **ajout seul** ;
  l'état courant est une projection. Les corrections sont des événements compensatoires.
- Protection à deux niveaux : privilèges SQL (pas d'UPDATE/DELETE pour `app`) et triggers bloquants.
- Les règles statutaires forment un **RuleSet** versionné, immuable une fois publié ;
  chaque réunion est figée sur une version à la convocation.

## Alternatives écartées

- Historisation par tables `_history` alimentées par triggers : l'état courant reste modifiable, la preuve est plus faible.
- Règles codées en dur : incompatible avec la réutilisation par d'autres associations.

## Conséquences

Requêtes de lecture via projections ; tests d'intégration obligatoires sur les privilèges et triggers ;
les migrations sont relues par la personne référente crypto & preuve.
