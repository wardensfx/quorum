# ADR-0009 — Framework web : SvelteKit

- Statut : proposed
- Date : 2026-11-29
- Exigences liées : REQ-OPS-001, REQ-UX-001, REQ-UX-002, REQ-UX-003

## Contexte

L'ADR-0001 fixe une stack TypeScript full-stack et renvoie le choix du framework web à un ADR dédié,
entre SvelteKit et Next.js. Les contraintes qui départagent :

- **UX mobile** : chaque action principale en moins de 30 secondes sur mobile (REQ-UX-001), souvent
  sur des téléphones d'entrée de gamme et un réseau de salle médiocre.
- **Accessibilité** RGAA AA (REQ-UX-003) et parcours qui ne dépendent d'aucune intégration (REQ-UX-002).
- **Auto-hébergement** en docker compose derrière Caddy (REQ-OPS-001), sans dépendance à un hébergeur.
- **Produit de preuve** : la surface d'attaque côté serveur doit rester petite et auditable.
- Temps réel par **SSE** (ADR-0001).
- Développement largement **agentique** ; domaine métier isolé du framework (architecture hexagonale).

## Décision

**SvelteKit** (Svelte 5), avec `@sveltejs/adapter-node`, dans `packages/web`.

- Les actions juridiques (procuration, émargement, vote) passent par des **form actions** qui
  fonctionnent sans JavaScript ; le JavaScript n'apporte que l'amélioration progressive.
- Le temps réel (quorum en direct, vue projetable) passe par des endpoints `+server.ts` qui renvoient
  un flux SSE.
- Le domaine (`core`, `rules`, `seal`, `crypto`, `ballot-secret`) n'importe jamais SvelteKit ; la
  règle est vérifiée par dependency-cruiser. `packages/web` est un adaptateur.
- `svelte-check` est exécuté en CI, en plus du typage TypeScript strict.
- Composants accessibles : primitives sans style (par exemple Bits UI) ou composants maison testés
  avec axe-core ; tout ajout de dépendance reste justifié (licence compatible AGPL).

## Alternatives écartées

- **Next.js (App Router)** : vivier de contributeurs React et écosystème de composants plus larges,
  et outils d'IA plus à l'aise. Écarté pour :
  - un runtime client plus lourd (React et React Server Components) sur des téléphones modestes ;
  - un modèle serveur plus complexe (RSC, server actions, cache, middleware), dont une partie est
    pensée pour l'hébergement Vercel ; en 2025, deux failles critiques ont touché précisément
    l'authentification par middleware (CVE-2025-29927) et l'exécution côté serveur via les React
    Server Components (CVE-2025-55182) ;
  - une amélioration progressive moins naturelle que les form actions de SvelteKit.
- **Rendu serveur sans framework** (templates + îlots JavaScript) : surface minimale, mais il
  faudrait réinventer routage, formulaires et typage de bout en bout.

## Conséquences

- Moins de JavaScript envoyé au client ; les parcours restent utilisables si le script échoue.
- Image Docker simple : un serveur Node produit par `adapter-node`.
- Vivier de contributeurs plus réduit qu'avec React. Atténuation : le domaine reste en TypeScript
  pur, hors framework, donc le choix est réversible à coût limité.
- Les agents confondent encore parfois la syntaxe Svelte 4 et Svelte 5 (*runes*) : `svelte-check`
  en CI et une consigne dans les règles des agents.
- Les deux projets sont sous licence MIT, compatible AGPL ; leur gouvernance (soutien de Vercel
  pour les deux) ne les départage pas.
