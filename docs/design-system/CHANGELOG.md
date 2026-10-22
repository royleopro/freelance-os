# Changelog design system

## 2026-10-22 — tokens: sync Figma (2e passe)

- **Modifié (Dark)** : `glow` passe de `purple-500` à `blue-500`. Seul écart trouvé à la relecture Figma (Light et Dark relus, tous modes).
- Aucun token ajouté, supprimé ni renommé. Pas de changement de contraste (`glow` n'est pas une paire texte).

## 2026-10-22 — tokens: sync Figma

**Source** : « Design System Global » (R38cUz1kzuuxsee9r2mjDH), lecture `use_figma` en lecture seule, Light et Dark. Dump : `design-tokens/figma-variables.json`.

- **Modifiés, échelle brand** : les 11 valeurs `brand-50…950` (brand-500 passe de `#00ff85` à `#5cfa75`).
- **Modifiés, polices** : `sans` = Work Sans (remplace Plus Jakarta Sans), `display` = Bricolage Grotesque (remplace Anton). `heading` (Satoshi) et `mono` (Geist Mono) inchangés. Chargement dans `src/app/fonts.ts`, classes dans `src/app/layout.tsx`.
- **Modifiés, références Light** : `background`, `secondary`, `sidebar` (slate-50/100 → neutral-100), `foreground`, `card-foreground`, `popover-foreground` (slate-950 → neutral-950), `secondary-foreground`, `sidebar-foreground` (→ neutral-900), `muted` (→ neutral-200), `muted-foreground` (→ neutral-600), `border` (→ neutral-200), `input` (→ neutral-300), `ring` (brand-800 → brand-600), `chart-1` (brand-800 → brand-500).
- **Modifiés, références Dark** : `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border` (→ neutral-700), `input` (→ neutral-600), `sidebar`, `sidebar-foreground` : passage de la famille slate à neutral.
- **Ajoutés** (`:root`, `.dark`, `@theme inline`) : `glow`, `priority-low`, `priority-low-foreground`, `priority-medium`, `priority-medium-foreground`, `priority-high`, `priority-high-foreground`, `secondary-hover`, `secondary-active`, `primary-hover`, `primary-active`.
- **Supprimés** : aucun.
- **Renommés** : aucun.
- Primitives natives Tailwind utilisées partout ; aucune primitive sur mesure.
- À trancher : `secondary-hover` (Figma `neutral/750` = `#333333`) et `secondary-active` (`neutral/850` = `#1e1e1e`) n'ont pas de primitive native exacte. Mappés sur `neutral-700` et `neutral-900` (écart de 13 et 7 par canal).

## 2026-10-10 — docs: page composant (Figma, matrice Light/Dark)

- Page Storybook par composant : lien Figma (registre `components.json`), capture Figma (`public/figma/<composant>.png`), matrice des variantes en Light et en Dark côte à côte, tableaux de props en `DocTable`.
- Décorateur Storybook : plus de `min-h-screen` ni de padding global, `layout: "centered"`. Les composants ne prennent plus toute la hauteur de l'écran dans la doc.
- Commande `/sync-component` mise à jour pour ce modèle.

## 2026-10-10 — ui: sync Badge depuis Figma

**Composant** : `Badge` (node 13-29, Design System Global).

- Variantes : `default`, `secondary`, `outline`, `success` (ajoutée), `warning` (ajoutée), `destructive`.
- Supprimées : `ghost`, `link` (absentes de Figma).
- Suppression des états focus et hover (le badge n'a pas d'état secondaire).
- Icône : composant lucide en premier enfant, padding gauche ajusté avec `has-[>svg:first-child]`.
- Dimensions : pastille `rounded-full`, texte `text-xs` avec interligne 20 px, graisse semibold, hauteur 24 px.
- Usages migrés : couleurs forcées remplacées par des variantes (29 badges inline, 21 entrées de configuration, 8 usages de ces configurations). Styleguide : `ghost` et `link` remplacés par `success` et `warning`.
- Correspondance retenue : vert → `success`, ambre et jaune → `warning`, rouge → `destructive`, autres teintes (bleu, violet, zinc…) → `secondary`.
- Étiquettes (`etiquetteConfig`) : toutes en `secondary`. La couleur reste disponible dans `color` pour les graphiques.
- « En attente » (paiements) : `warning`.
- À corriger dans Figma : symbole `variant=outlin, icon=true` (faute de frappe).
