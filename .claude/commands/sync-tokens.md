---
description: Synchronise les variables Figma (Design System Global) avec src/app/globals.css
---

Synchronise les tokens du design system depuis Figma. Figma est la source de vérité : en cas d'écart, Figma gagne.
Précisions éventuelles de l'utilisateur : $ARGUMENTS

## 0. Avant de commencer
- Vérifie la branche git : si c'est `main`, arrête-toi et demande sur quelle branche travailler.
- Vérifie qu'il n'y a pas de modifications non commitées dans `src/app/globals.css`. S'il y en a, demande quoi en faire.

## 1. Lire Figma
Fichier « Design System Global » (fileKey `R38cUz1kzuuxsee9r2mjDH`), page Fondations (node `13:124`).
Avec `get_variable_defs` (jamais en déduisant les valeurs du rendu), lis :
- le frame « Couleurs — Semantics » (Light) et le frame « Couleurs — Semantics (Dark) » ;
- l'échelle `brand` (50 → 950) ;
- les typographies (familles) et les rayons.
Si un frame est introuvable ou si le MCP ne répond pas (Figma desktop fermé, serveur MCP désactivé), arrête-toi et dis-le.

## 2. Comparer
Compare avec `src/app/globals.css` et affiche un tableau des écarts uniquement :
`token | Figma | code actuel | action (ajout / modification / suppression)`.
Si rien n'a changé, dis-le et arrête-toi.

## 3. Appliquer
Règles de structure (ne pas les changer) :
- `@theme` : échelle `brand-*`, polices. Pas de `--color-*: initial`.
- Rayons, espacements, tailles de texte : ne redéfinis une valeur dans `@theme` que si Figma diffère de l'échelle native de Tailwind.
- `:root` = Light, `.dark` = Dark. Valeurs en `var(--color-…)`, jamais en hex.
- Primitives : celles natives de Tailwind v4. Un écart de quelques unités en hex avec Figma est un arrondi OKLCH → hex : utilise la primitive native la plus proche. N'ajoute une primitive sur mesure que si aucune primitive native n'est proche, et signale-le.
- `@theme inline` : expose chaque sémantique en `var()`, sans hex.
- Un **nouveau** token sémantique est ajouté aux trois endroits : `:root`, `.dark` et `@theme inline`.
- Un token **supprimé ou renommé** dans Figma : ne le supprime pas automatiquement. Liste ses usages dans le code et demande-moi.
- Le bloc LEGACY en bas du fichier ne se modifie pas.
- Aucun composant, aucune page, aucun autre fichier, sauf `layout.tsx` si une police change.

## 4. Vérifier
- L'app compile (`npx tsc --noEmit` peut échouer pour des raisons sans rapport : distingue-les).
- Storybook : les pages Fondations lisent `globals.css` en direct, donc rien à modifier. Vérifie seulement que les nouveaux tokens y apparaissent. Si une page a une liste en dur, signale-le.
- Contraste : signale toute paire `X` / `X-foreground` modifiée qui passe sous 4,5:1.

## 5. Finaliser
- Ajoute une entrée en haut de `docs/design-system/CHANGELOG.md` (crée-le si besoin) : date, tokens ajoutés, modifiés, supprimés.
- Montre-moi le récapitulatif et le diff, puis commite sur la branche courante avec le message `tokens: sync Figma (AAAA-MM-JJ)`. Ne pousse pas.