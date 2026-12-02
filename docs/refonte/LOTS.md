# Lots de la refonte

Ordre conseillé : 0 → 1 → 2 → 3 → 4 → … Chaque lot = une branche `refonte/lot-N-nom` + une PR vers `refonte`.
Les maquettes sont dans `docs/refonte/maquettes/`. Pour chaque lot : lire la maquette, puis la page actuelle dans `src/app/(dashboard)/…`.

Légende SQL : 🗄️ = changement possible, à signaler (voir protocole dans le README).

---

## Lot 0 — Préparation git et docs
**Branche** : `refonte/lot-0-prep`
- Créer le tag et la branche `legacy/pre-refonte` à partir de `main`, créer la branche `refonte`.
- Ajouter `docs/refonte/` (ces fichiers + `maquettes/`) et la section « Refonte » dans `CLAUDE.md`.
- Vérifier que `legacy/pre-refonte` génère bien un aperçu Vercel.
**Terminé quand** : l'ancienne version est récupérable en un clic, la doc est dans `refonte`.
**SQL** : aucun.

## Lot 1 — Fondations et composants partagés
**Branche** : `refonte/lot-1-fondations` · **Maquettes** : toutes (surtout `dashboard`, `etats`)
- **Tokens** (`globals.css`) — règle « tokens uniquement » du README, avec contrôle grep avant chaque PR : nouveau vert de marque comme `primary` (remplace l'ancien `#0ACF83`), fonds, rayons, ombres. Dark par défaut. Polices : Satoshi pour les titres, Work Sans pour le texte.
- **Layout** : sidebar en verre (flou + halo lumineux derrière), liste plate sans titres de section : Dashboard, Projets, Devis, Statistiques, Heures, Calendrier, Trésorerie, Objectifs ; en bas Paramètres (icône engrenage) puis bloc profil (avatar initiales, nom, déconnexion). Bouton menu dans le header sur desktop ; sur mobile, menu plein écran ouvert par « Plus » (pas de bouton menu dans le header).
- **Structure mobile** (voir « Mobile » du README) : barre de navigation du bas, header 1 ligne + feuille Filtres, bouton + flottant (actions rapides), panneaux en feuilles du bas, tableaux en cartes. Mutualisée dans le layout et les composants (`SidePanel` devient une feuille du bas sous 860 px).
- **Header collant** : titre à gauche ; filtres globaux (année…) et bouton « masquer les montants » à droite ; actions de la page en dessous.
- **Composants** : `SidePanel` (Sheet), `DetailDialog`, `ConfirmDialog` (AlertDialog), `DatePicker` personnalisé (calendrier en français, lundi en premier, bornes min/max), `DurationInput` (heures + minutes, raccourcis 0h30 · 1h · 2h · 4h · 7h), `Amount` (masquage par flou), `Tabs` et `Segmented` avec état sélectionné bien visible, `Select` avec chevron correct, cartes KPI responsive (4 → 2×2 → 1), toasts, `Skeleton`, `EmptyState`, `ErrorState`.
- **Utilitaires** : `formatHeures(n)` → `2h18`, `formatEuro`.
- **Hauteur des contrôles** : 40 px partout.
**SQL** : aucun.

## Lot 2 — Dashboard
**Branche** : `refonte/lot-2-dashboard` · **Maquette** : `dashboard.html`
- Sélecteur d'année global qui pilote toute la page. Cartes : CA (barre par statut, objectif), Salaire mensuel net (dialog de détail avec onglets 6 mois / année / depuis le début ; pour une année passée : moyenne de l'année, sans onglets), Solde Qonto (année en cours seulement), Heures de travail (2026 : Jour / Semaine / Mois avec détail par étiquette au survol et drill-down ; années passées : barres par mois).
- Actions rapides, chacune ouvre un panneau : **Ajouter des heures**, **Créer un devis**, **Exporter un rapport** (réutilisé au lot 8), **Simuler mon URSSAF** (dialog, remplace la page Simulateur).
- Retirer les blocs Tâches et Agenda (l'ancien). La carte **« Cette semaine »** (aperçu de la semaine du calendrier) est ajoutée au **lot 10**, pas ici.
- Les formulaires « Ajouter des heures » et « Créer un devis » sont des composants partagés, réutilisés dans Heures, Projets et Devis.
**SQL** : 🗄️ aucun attendu.

## Lot 3 — Projets (liste + détail)
**Branche** : `refonte/lot-3-projets` · **Maquette** : `projets.html`
- Liste : bascule tableau / cartes, filtres, source du contact pour les projets externes (réseau, Malt, LinkedIn, recommandation, prospection). Projets internes : « — » à la place des chiffres, jamais de devis.
- Détail : devis en accordéon avec **barre d'heures par devis** (réalisé / budget), bouton **Clôturer** avec date + confirmation, puis **Rouvrir** ; les heures saisies vont au dernier devis actif (logique existante `heures-par-devis.ts`, `statut_heures`, `date_cloture`).
- Paiements : barre de paiement seulement s'il y a des paiements non tous payés ; si tout est payé, un tag « Payé » ; statuts prévisionnel / signé / facturé / payé ; récurrence ; panneau de gestion.
- Retirer la section Tâches.
**SQL** : 🗄️ normalement aucun (tout existe). Signaler si une colonne manque.

## Lot 4 — Devis (nouvelle page)
**Branche** : `refonte/lot-4-devis` · **Maquette** : `devis.html`
- 4 KPI (Total signé, Heures restantes, Reste à facturer, En attente de signature), filtres (recherche, statut, projet, année), tableau ou cartes, mini-barre d'heures et de paiements par devis.
- Œil → dialog de détail ; crayon → panneau (création, modification, suppression via AlertDialog) ; clôture / réouverture avec date.
**SQL** : 🗄️ aucun attendu.

## Lot 5 — Heures
**Branche** : `refonte/lot-5-heures` · **Maquette** : `heures.html`
- KPI, graphique par période, répartition par étiquette, historique par semaine, panneau Ajouter / Modifier une session (saisie heures + minutes), suppression par AlertDialog.
**SQL** : 🗄️ aucun attendu.

## Lot 6 — Trésorerie
**Branche** : `refonte/lot-6-tresorerie` · **Maquette** : `tresorerie.html` · page actuelle : `/abonnements`
- Scénario (salaire net simulé, inclure le prévisionnel), projection sur 12 mois glissants (mois en cours en premier), abonnements, provisions, synchro Qonto depuis la carte projection.
- Renommer la route en `/tresorerie` avec redirection depuis `/abonnements`.
**SQL** : 🗄️ aucun attendu.

## Lot 7 — Objectifs
**Branche** : `refonte/lot-7-objectifs` · **Maquette** : `objectifs.html`
**SQL** : 🗄️ aucun attendu.

## Lot 8 — Statistiques et export (remplace Rapport)
**Branche** : `refonte/lot-8-statistiques` · **Maquette** : `statistiques.html`
- Reprend le contenu utile de l'ancienne page Rapport + CA par source ; graphique CA mensuel avec objectif (hachuré = reste à faire, trait fin pointillé si dépassé).
- Bouton **Exporter** → panneau : période (mois / trimestre / année), sections CA, Heures, **Valeur temps facturable** (option, décochée par défaut) → PDF vectoriel (logique `jsPDF` existante de `rapport/page.tsx`).
- Supprimer l'ancienne page `/rapport` à la fin du lot.
**SQL** : 🗄️ aucun attendu.

## Lot 9 — Paramètres
**Branche** : `refonte/lot-9-parametres` · **Maquette** : `parametres.html`
- Onglet **Fiscalité** : taux URSSAF et taux d'impôts, et **régime d'impôt par année** (versement libératoire ou barème), avec ajout de l'année suivante. C'est la seule vraie nouveauté de données.
- Onglet **Qonto** : connexion, clé secrète, IBAN, synchro, dernières transactions, déconnexion (AlertDialog).
- Onglet **Données** : sauvegarde (`/api/backup`) + import CSV (projets, sessions d'heures, transactions CA).
- **Rappel de sauvegarde** : toast après 7 jours sans sauvegarde, lien vers Paramètres.
- Brancher le régime par année dans : Dashboard (salaire net), Trésorerie, simulateur URSSAF.
**SQL** : 🗄️ **oui probable** — voir `SQL-A-FAIRE.md` (clé `regime_impot_<année>` dans `parametres`, sans changement de structure si on garde la table clé/valeur).

## Lot 10 — Calendrier + aperçu de la semaine du Dashboard
**Branche** : `refonte/lot-10-calendrier` · **Maquettes** : `calendrier.html`, `dashboard.html` (carte « Cette semaine ») · **Spec complète** : `CALENDRIER.md` · **Prompt** : `PROMPT-CALENDRIER.md`
- **Phase A (ce lot)** : tables et logique (`src/lib/calendrier.ts` testé), page `/calendrier` (vues Semaine / Mois / Trimestre, 3 cartes Jours consacrés / Congés / Jours libres, filtre client, dialog du jour, panneaux Ajouter un jour / Congés / Partager), page client publique `/dispo/[token]` (lecture seule), carte « Cette semaine » du Dashboard, entrée « Calendrier » dans la navigation.
- **Phase B (lot 10b, après validation)** : Google Agenda (lecture informative, événements « occupé » selon les règles de blocage).
- **Phase C (à discuter)** : cal.com. Points techniques non vérifiés, voir `PROMPT-CALENDRIER.md`.
- Règles clés : week-ends posables mais hors « Jours libres » ; pas de jours fériés ; pas de demandes de jours par les clients ; présentiel = toujours bloquant dans Google, distance = au choix (interrupteur, défaut off) ; les événements Google affichés ne bloquent jamais rien.
**SQL** : 🗄️ **oui** — voir `SQL-A-FAIRE.md` (nouvelles tables, additif, aucun changement des tables existantes).

## Lot 11 — Connexion, états, nettoyage final
**Branche** : `refonte/lot-11-finitions` · **Maquettes** : `connexion.html`, `etats.html`
- Page de connexion (Supabase email + mot de passe), états de chargement / vide / erreur / 404 appliqués partout, remplacement des `loading.tsx`.
- Nettoyage : **ne rien supprimer**. Tâches, Simulateur, Rapport et Notion sortent de la navigation et ne sont plus liés nulle part, mais leur code reste en place (pages, API, composants, hooks, tables). Le simple retrait des liens suffit ; une suppression éventuelle se décide plus tard, hors refonte.
- Revue d'accessibilité (focus, contraste, clavier), mobile 390 px sur toutes les pages (chaque lot doit déjà l'avoir validé). Corriger notamment le débordement horizontal connu sur Heures et Projets.
**SQL** : aucun. Aucune table ni colonne n'est supprimée.

---

## Fin de refonte
PR `refonte` → `main` : relue, testée sur l'aperçu Vercel, avec toutes les entrées de `SQL-A-FAIRE.md` marquées « exécuté ». `legacy/pre-refonte` et le tag `pre-refonte` restent en place.
