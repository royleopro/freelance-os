---
description: Synchronise un composant Figma avec son composant code (shadcn) et sa doc Storybook. Usage : /sync-component Badge [lien Figma optionnel]
argument-hint: <NomDuComposant> [lien Figma]
---

Synchronise le composant **$ARGUMENTS** de Figma vers le code. Figma est la source de vérité.
Relis d'abord la section 0 du doc de contexte du design system.

## 0. Vérifications préalables
- Si la branche git est `main`, arrête-toi et demande sur quelle branche travailler.
- Si aucun nom de composant n'est fourni, demande-le.

## 1. Trouver le composant dans Figma
- Cherche le nom dans `docs/design-system/components.json` (registre `{ "Badge": "<lien Figma du component set>" }`).
- Sinon, utilise le lien fourni en argument et ajoute-le au registre.
- Sinon, cherche le component set par son nom avec `get_metadata` dans le fichier « Design System Global » (fileKey `R38cUz1kzuuxsee9r2mjDH`). Si tu trouves plusieurs candidats, ou aucun, demande-moi le lien.
- Si le MCP Figma ne répond pas (Figma desktop fermé, serveur MCP désactivé), arrête-toi et dis-le.

## 2. Lire le composant Figma
Utilise le skill `figma-design-to-code` s'il est disponible, puis `get_design_context`, `get_variable_defs` et `get_screenshot` sur le component set. Relève :
- les propriétés de variantes et leurs valeurs, les propriétés booléennes, texte et instance swap ;
- la structure (calques, auto layout, padding, gap, rayon, bordure, typographie) ;
- les variables utilisées par chaque variante, en Light et en Dark ;
- la description du composant et les annotations.

**Capture** : enregistre la capture Light du component set (tous les symboles visibles) dans `public/figma/<slug>.png`, où `<slug>` est le nom du composant en minuscules (ex. `public/figma/badge.png`). Si l'outil ne permet pas d'écrire le fichier, copie l'image qu'il a produite. Cette capture est affichée dans la doc du composant.

## 3. Audit du composant Figma (avant de toucher au code)
Signale tout ce qui est illogique ou incomplet, avec sa gravité (bloquant / à corriger / suggestion) :
- valeur en dur non reliée à une variable ;
- couleur reliée à une primitive au lieu d'une sémantique ;
- variable utilisée qui n'existe pas dans `globals.css` (→ proposer `/sync-tokens`) ;
- fond `X` sans son `X-foreground`, ou paire sous 4,5:1 en Light ou en Dark ;
- incohérences entre variantes (padding, hauteur, rayon, typo différents sans raison) ;
- noms de propriétés ou de valeurs qui s'écartent des conventions shadcn (`variant`, `size`, `default`…) ;
- composant interactif sans état focus (`ring`) ou disabled ; composant non interactif avec des états hover ;
- dimension hors de l'échelle Tailwind (ex. padding 13 px) ;
- faute de frappe dans les noms de variantes ou de symboles (ex. `outlin`).
Si un point est **bloquant**, arrête-toi ici et présente l'audit.

## 4. Lire le code
- Trouve le composant (ex. `src/components/ui/badge.tsx`). S'il n'existe pas, installe-le avec la CLI shadcn.
- Relève ses variantes (cva), ses props et ses classes.
- Compte les usages de chaque variante dans l'app (y compris les variantes passées par variable).

## 5. Comparer et me montrer le plan
Affiche un tableau `élément | Figma | code | action`, puis attends ma validation si au moins un des cas suivants se présente :
- une variante présente en code mais absente de Figma : liste ses usages (fichier:ligne) et propose un remplacement pour chacun ;
- un changement qui modifie l'API du composant (prop renommée ou supprimée) ;
- un point « à corriger » de l'audit.
Sinon, passe directement à l'étape 6.

## 6. Appliquer
- **Édition ciblée** du composant existant : on modifie les variantes cva et les classes, on ne réécrit pas le composant et on ne touche pas à la couche Radix (`asChild`, comportements, ARIA).
- Couleurs : uniquement des classes sémantiques (`bg-success`, `text-success-foreground`, `border-border`…).
- **Aucune couleur forcée** : pas de `bg-*`, `text-*`, `border-*` de couleur dans `className`, ni dans un objet de configuration. Une couleur de statut passe par une variante du composant (`success`, `warning`, `destructive`, `secondary`).
- Dimensions et typographie : classes de l'échelle Tailwind (`px-2`, `rounded-md`, `text-xs`…).
- Aucune valeur arbitraire (`bg-[#…]`, `p-[13px]`), aucune classe legacy (`brand-accent`, `status-*`…).
- Pas d'état focus, hover ou disabled si Figma n'en définit pas (ex. Badge : aucun état).
- Icône : composant lucide en premier enfant ; le padding s'ajuste avec `has-[>svg:first-child]`, sans prop dédiée.
- Noms des variantes et des props identiques à Figma.
- Variante supprimée (après validation) : remplace ses usages comme convenu, puis retire-la. Laisse TypeScript confirmer qu'il ne reste aucun usage.
- Ne modifie aucun autre composant ni aucune page, sauf pour remplacer les usages validés.

## 7. Storybook
- **Stories** (`src/components/ui/<composant>.stories.tsx`) : `meta` exporté par défaut (avec `component` et `argTypes.variant.options`), une story par variante, une story icône si le composant en accepte une, et une story « Toutes les variantes ». **Ne pas mettre le tag `autodocs`** : la doc vient de la page MDX.
- **Page MDX** (`src/docs/composants/<composant>.mdx`), rattachée aux stories. Gabarit :

  ```mdx
  import { Meta, Controls, Stories } from "@storybook/addon-docs/blocks";
  import * as <Composant>Stories from "../../components/ui/<composant>.stories";
  import <Composant>Meta from "../../components/ui/<composant>.stories";
  import { ComponentDoc, VariantMatrix, DocTable } from "../blocks";

  <Meta of={<Composant>Stories} />

  # <Composant>

  <ComponentDoc name="<Composant>" />

  ## Variantes

  <VariantMatrix meta={<Composant>Meta} />

  <Controls />

  ## Rôle
  ...
  ## Props
  <DocTable columns={["Prop", "Valeurs", "Défaut"]} rows={[ ... ]} />
  ...
  ## Toutes les stories

  <Stories />
  ```

  Les sections suivantes sont à remplir dans cet ordre : Rôle, Props, Tokens, Règles, Accessibilité, À éviter.
  - `ComponentDoc` affiche le lien Figma (registre) et la capture `public/figma/<slug>.png`.
  - `VariantMatrix` génère la matrice des variantes en Light et en Dark côte à côte, depuis `argTypes`. Si le composant a un axe de variantes autre que `variant`, passe `axis="<nom>"`. Si une icône est attendue, passe `icon={<Icône />}`.
  - Les tableaux se font avec `DocTable` (colonnes et lignes en props), jamais en Markdown : le Markdown ne s'affiche pas correctement dans Storybook.
  - Dans les cellules de `DocTable`, utiliser `<span className="font-mono text-xs">` pour le code.
- La page apparaît sous le même titre que le composant (`UI/<Composant>`), jamais dans un groupe « Composants ».
- Le gabarit se remplit avec la description et les annotations Figma ; ce que tu déduis toi-même est marqué « à valider ».

## 8. Vérifier
- Le projet compile (distingue les erreurs causées par ce changement des erreurs préexistantes).
- Storybook indexe les stories et la page MDX sous `UI/<Composant>`, sans erreur « autodocs ».
- Compare la matrice (Light et Dark) avec la capture Figma, et signale les écarts.

## 9. Rapport et commit
Présente :
- ce qui a changé (variantes, classes, API) ;
- les erreurs ou incohérences restantes, côté Figma et côté code ;
- les décisions qui m'attendent.
Ajoute une entrée dans `docs/design-system/CHANGELOG.md`, puis commite sur la branche courante avec le message `ui: sync <Composant> depuis Figma`. Ne pousse pas.
