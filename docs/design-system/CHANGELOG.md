# Changelog design system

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
