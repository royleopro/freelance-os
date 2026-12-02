# Refonte Freelance OS — mode d'emploi

Objectif : refaire l'interface de toute l'app à partir des maquettes validées, **sans casser la version actuelle** ni la base de données.

## Source de vérité

- **Maquettes** : `docs/refonte/maquettes/*.html`. Ce sont des pages HTML autonomes, à ouvrir dans un navigateur. Elles font foi pour la structure, les interactions et les textes. **Lire `maquettes/captures/` pour voir le rendu** (voir « Comment lire les maquettes »).
  - Elles utilisent des **données d'exemple** et **simulent** certaines actions (synchro Qonto, sauvegarde, import CSV, export PDF, connexion). Le vrai comportement vient de l'app actuelle : on le garde et on le branche.
  - Ne pas recopier leur CSS. Reproduire le rendu avec Tailwind + shadcn + les tokens de `globals.css` (voir lot 1).
- **Logique métier existante** : `src/lib/*` (heures par devis, récurrence, privacy…). On la réutilise, on ne la réécrit pas, sauf si le lot le demande.
- **Découpage** : `docs/refonte/LOTS.md`.
- **Calendrier** : spec dédiée `docs/refonte/CALENDRIER.md` et prompts `docs/refonte/PROMPT-CALENDRIER.md` (lot 10).
- **Journal SQL** : `docs/refonte/SQL-A-FAIRE.md`.

## Comment lire les maquettes (important)

Les graphiques, tableaux et listes des maquettes sont **dessinés par du JavaScript à partir de données d'exemple** : le HTML source contient peu de texte visible. Lire le code seul ne donne donc pas le rendu.

1. **Référence visuelle** : `maquettes/captures/`, une image par page en desktop (`<page>-desktop.png`) et en mobile 390 px (`<page>-mobile.png`), plus une image par panneau ou dialog (`<page>-<id>.png`, par exemple `dashboard-ovHours.png`). **Regarder ces images en premier.**
2. **Pour inspecter un détail** (interaction, état, survol) : ouvrir la maquette dans un navigateur (Playwright) plutôt que lire la source, puis cliquer.
3. **Les données d'exemple ne sont pas des données de référence** : un graphique vide dans l'app réelle = état vide (`etats.html`), pas un bug. Les chiffres réels viennent de Supabase via `src/lib/*`.
4. Un graphique de la maquette = un composant à construire avec les vraies données ; reprendre sa **forme** (type, légende, couleurs par token, interactions), pas ses valeurs.

## Règles d'interaction (valables partout)

| Besoin | Composant |
|---|---|
| Voir plus d'infos | **Dialog** (bouton œil) |
| Créer ou modifier | **Panneau latéral** (Sheet) |
| Supprimer ou action sensible | **AlertDialog** |
| Une info ne s'affiche qu'**une seule fois** dans une page | pas de doublon |

## Règles transverses

- **Heures** : toujours au format `2h18` (jamais `2,3 h`). Saisie en deux champs heures + minutes. Un seul utilitaire de formatage dans `src/lib`.
- **Montants** : tous masquables par le bouton œil du header (flou), état mémorisé.
- **Hauteur des contrôles** : 40 px (boutons, boutons icône, selects, champs).
- **Dates** : sélecteur personnalisé, jamais le picker natif.
- **Header** : collant sur toutes les pages (titre, bouton menu, filtres globaux, actions de la page). Le bouton menu est toujours visible (tiroir sur mobile).
- **Responsive** : cartes KPI en 4 colonnes, puis 2×2, puis 1 colonne. Aucun scroll horizontal de page à 390 px.

## Mobile (≤ 860 px) — structure commune

Les maquettes contiennent la version mobile de chaque page (ouvrir à 390 px de large). Structure à reproduire partout, dans le layout partagé (lot 1) :

| Élément | Comportement mobile |
|---|---|
| **Navigation** | Barre du bas : Dashboard, Projets, Heures, Trésorerie, **Plus**. « Plus » ouvre le menu complet (Calendrier, Devis, Statistiques, Objectifs, Paramètres, profil) en **plein écran** ; la barre reste visible, « Plus » est allumé et un second appui referme. **Pas de bouton menu dans le header** sur mobile. |
| **Header** | Collant, **1 ligne** : titre · bouton **Filtres** (affiche la valeur courante, ex. « Novembre 2026 ») · œil (masquer les montants). Pas de boutons d'action dans le header. |
| **Filtres globaux** (année, période) | Déplacés dans une **feuille du bas « Filtres »** (bouton « Terminé »). Même composant que sur desktop, simplement déplacé. |
| **Actions rapides** | **Bouton + flottant** en bas à droite, au-dessus de la barre du bas. 1 action : l'exécute directement ; plusieurs : feuille « Actions rapides ». Masqué quand un panneau, une feuille ou le tiroir est ouvert. Absent des pages sans action. |
| **Tableaux** | Une **carte par ligne** (1re colonne = titre, autres colonnes = étiquette + valeur). Jamais de scroll horizontal. |
| **Panneaux de création / modification** | **Feuille du bas** (presque plein écran, poignée en haut, boutons du pied pleine largeur). Dialogs de détail et AlertDialogs restent centrés. |
| **Toasts** | Au-dessus de la barre du bas. |

Règles : cible tactile ≥ 40 px, marge latérale 16 px, `env(safe-area-inset-*)` respecté, aucun scroll horizontal de la page.
- **Dark par défaut.**
- **Tokens uniquement** : aucune couleur (`#hex`, `rgb()`, `rgba()`), aucun rayon, aucune ombre, aucune taille de police en dur. Tout passe par les tokens de `globals.css` / Tailwind (`bg-card`, `text-muted-foreground`, `rounded-xl`, `shadow-lg`, `text-sm`…). Les voiles et fonds translucides se font avec `color-mix()` ou l'opacité Tailwind sur un token (ex. `bg-background/70`). Les espacements suivent l'échelle Tailwind. Si un besoin n'a pas de token, Claude Code **le signale et propose un nouveau token** dans `globals.css` au lieu de coder une valeur en dur. Ne jamais recopier le CSS d'une maquette.
- **Hors périmètre** (ne pas reconstruire, ne pas supprimer : on les retire seulement de la navigation) : Tâches, LinkedIn, YouTube, page Simulateur (remplacée par le dialog « Simuler mon URSSAF » du Dashboard), page Rapport (remplacée par Statistiques + export), synchro Notion. **Le Calendrier n'est plus hors périmètre** : il est reconstruit au lot 10 (voir `CALENDRIER.md`).

## Stratégie git

```
main                      production actuelle, intouchée pendant la refonte
legacy/pre-refonte        copie figée de main avant refonte (+ tag pre-refonte)
refonte                   branche d'intégration de la refonte
refonte/lot-N-nom         une branche par lot, PR vers `refonte`
```

- Jamais de push direct sur `main`. À la fin : une PR `refonte` → `main`, relue, puis déployée.
- `legacy/pre-refonte` reste déployable sur Vercel (preview) : on peut retourner à l'ancienne version à tout moment.
- Une PR par lot, avec l'aperçu Vercel et la section « 🗄️ SQL » (voir plus bas).

## Protocole SQL (important)

La base Supabase est **partagée** entre l'ancienne version et la refonte. Donc :

1. **Au début de chaque lot**, Claude Code regarde si le lot nécessite un changement de schéma ou de données (colonne, table, vue, clé `parametres`, contrainte).
2. **Il le signale explicitement**, même si c'est minime : dans sa réponse et dans la PR, section `🗄️ SQL` avec soit « Aucun changement SQL », soit le SQL exact.
3. Il **n'exécute rien** (il ne peut pas) : il écrit le fichier dans `supabase/AAAAMMJJ-nom.sql`, ajoute une entrée dans `docs/refonte/SQL-A-FAIRE.md`, affiche le bloc à copier et écrit : « ⚠️ À exécuter manuellement dans Supabase SQL Editor ».
4. Il **s'arrête** sur ce point et attend la confirmation « SQL exécuté » avant de tester ou de continuer le code qui en dépend.
5. Règles du SQL : **additif et rétrocompatible** (l'ancienne version doit continuer à marcher), idempotent (`if not exists`, `on conflict do nothing`), jamais destructif avant le lot final de nettoyage, avec une ligne de retour arrière en commentaire.
6. Il mentionne aussi tout ce qui **pourrait** nécessiter du SQL sans en être sûr (doute = signalement).

## Définition de « terminé » pour un lot

- Le rendu correspond à la maquette à 1280 px et à 390 px (comparer côte à côte).
- **Mobile vérifié à 390 px** : barre du bas, header 1 ligne + feuille Filtres, bouton +, tableaux en cartes, panneaux en feuilles du bas, aucun scroll horizontal de la page (`document.documentElement.scrollWidth <= 390`).
- Données réelles branchées, aucune donnée d'exemple restante, aucun comportement simulé.
- États couverts : chargement (squelette), vide, erreur (voir `maquettes/etats.html`).
- `npm run lint` et `npm run build` passent.
- **Contrôle tokens** : `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(|[0-9]+px" src --include=*.tsx --include=*.css` ne remonte rien de nouveau hors `globals.css` (les exceptions sont justifiées dans la PR).
- Aucun changement de comportement métier non demandé.
- PR ouverte vers `refonte` avec : captures avant/après, liste des écarts avec la maquette (et pourquoi), section `🗄️ SQL`.

## Lancer un lot (prompt à copier dans Claude Code)

> Lis `docs/refonte/README.md` et `docs/refonte/LOTS.md`. Fais le **lot N**. Regarde les captures de `docs/refonte/maquettes/captures/` pour ce lot (desktop, mobile, panneaux) et ouvre la maquette HTML dans un navigateur pour les interactions. Crée la branche `refonte/lot-N-<nom>` depuis `refonte`. Avant de coder : résume ce que tu comptes faire et dis-moi s'il y a un changement SQL à prévoir. Suis le protocole SQL du README. À la fin, ouvre la PR vers `refonte`.
