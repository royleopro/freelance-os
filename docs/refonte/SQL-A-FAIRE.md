# Journal SQL de la refonte

Claude Code ajoute ici chaque changement SQL, **avant** de continuer le code qui en dépend. Léo coche quand c'est exécuté dans le Supabase SQL Editor.

Rappel : changements additifs, rétrocompatibles, idempotents. La base est partagée avec l'ancienne version.

| Lot | Fichier | Statut |
|---|---|---|
| 9 | `supabase/20261127-regime-impot-par-annee.sql` | ⏸️ reporté par Léo (non exécuté, à reprendre plus tard) |
| fiche projet | `supabase/20261202-statut-previsionnel.sql` | ⏳ à exécuter (statut `previsionnel` dans la contrainte) |
| 10 | `supabase/20261202-calendrier.sql` puis `supabase/20261203-calendrier-acces.sql` | ⏳ à exécuter dans cet ordre |
| 10c | `supabase/20261202-jours-a-placer.sql` | ✅ exécuté par Léo |
| couleur/icône projet | `supabase/20261204-projet-couleur-logo.sql` | ✅ exécuté par Léo (2 colonnes sur `projets`, rien d'autre) |
| logo projet | `supabase/20261205-projet-logo.sql` | ✅ exécuté par Léo (1 colonne `logo_path`, bucket public `projet-logos`, 4 règles sur `storage.objects`) |

## Entrée — logo par projet

Pourquoi : importer un logo pour un projet ; il remplace la pastille couleur et icône quand il existe.
⚠️ À exécuter manuellement dans Supabase SQL Editor (après validation de Léo)
Fichier : `supabase/20261205-projet-logo.sql`
Retour arrière : en commentaire en fin de fichier.
Code qui en dépend : onglet « + Logo » du sélecteur de projet (upload), affichage du logo sur la pastille, la liste, la fiche et les graphiques.

Points de décision :
- Bucket **public** (choix de Léo : le plus simple). Le logo s'affiche par URL directe, sans URL signée.
- Écriture, modification et suppression réservées aux utilisateurs connectés ; la lecture est ouverte à tous (bucket public).
- Aucune modification de la vue `projets_with_ca`.

## Entrée — couleur et icône par projet

Pourquoi : chaque projet a une couleur (palette dédiée, distincte des états) et une icône par défaut selon le type. Les logos (images) viendront dans un SQL séparé.
⚠️ À exécuter manuellement dans Supabase SQL Editor (après validation de Léo)
Fichier : `supabase/20261204-projet-couleur-logo.sql`
Retour arrière : en commentaire en fin de fichier.
Code qui en dépend : sélecteur de couleur et d'icône dans le dialog projet, affichage sur la liste et la fiche projet, couleurs des graphiques par projet. L'app lit ces colonnes dans la table `projets` (pas dans la vue).

Points de décision :
- Aucune modification de la vue `projets_with_ca` : pas de risque sur les montants.
- Pas de contrainte `check` sur `couleur` : la liste des couleurs vit dans le code, pour pouvoir la faire évoluer sans migration.

## Entrée — jours à placer (lot 10c, §2 bis)

Pourquoi : engagements de jours sans date (ex. RATP 40 j sur janv.–juin 2027), répartis par mois à la main.
⚠️ À exécuter manuellement dans Supabase SQL Editor (après validation de Léo)
Fichier : `supabase/20261202-jours-a-placer.sql`
Retour arrière : en commentaire en tête du fichier.
Code qui en dépend : bandeau « À placer », panneaux « Jours à placer », décompte des cartes (vues mois et trimestre).

Points de décision :
- Un seul engagement par projet et par mois, imposé par la base (unique `projet_id, mois`).
- Les colonnes `devis.date_debut` / `date_fin` sont déjà écrites par l'application ; le fichier les ajoute en no-op si elles existent. Vérifie qu'elles existent bien en base.
- Accès : même schéma que les autres tables du calendrier (RLS + utilisateur connecté).

## Changement prévu : régime d'impôt par année (lot 9)

La table `parametres` est une table clé/valeur : **pas de DDL nécessaire**, uniquement des lignes.

```sql
-- Régime d'impôt par année : 'vl' = versement libératoire, 'bareme' = barème classique
insert into parametres (cle, valeur) values
  ('regime_impot_2024', 'bareme'),
  ('regime_impot_2025', 'vl'),
  ('regime_impot_2026', 'vl'),
  ('regime_impot_2027', 'vl')
on conflict (cle) do nothing;
-- Retour arrière : delete from parametres where cle like 'regime_impot_%';
```

À confirmer avec Léo avant exécution :
- les valeurs de chaque année (celles-ci viennent de la maquette) ;
- le comportement quand une année n'a pas de ligne (régime de l'année précédente ?).

## Entrée — calendrier (lot 10, phase A)

Pourquoi : jours planifiés par projet (présentiel / distance, demi-journées), congés et indisponibilités, lien de partage par projet.
⚠️ À exécuter manuellement dans Supabase SQL Editor (après validation de Léo)
Fichiers, à exécuter dans cet ordre :
1. `supabase/20261202-calendrier.sql` : tables, colonne `projets.dispo_token`, RLS activée.
2. `supabase/20261203-calendrier-acces.sql` : politiques pour l'utilisateur connecté et fonction `dispo_publique` pour la page client.
Retour arrière : en commentaire en fin de chaque fichier.
Code qui en dépend : `/calendrier`, `/dispo/[token]`, carte « Cette semaine » du Dashboard, `src/lib/calendrier.ts`.

Points de décision :
- Pas de `user_id`, comme le reste du schéma. L'app n'a pas de clé service : elle lit avec la session connectée, et la page publique passe par la fonction `dispo_publique`.
- La spec `CALENDRIER.md` (version précédente, avec `user_id`, RLS et `calendrier_liens`) est à mettre à jour.
- Le lien de partage est une colonne `projets.dispo_token`, pas une table.
- Les règles « un seul créneau jour OU matin/après-midi par date » se vérifient dans le code (`calendrier.ts`) ; un déclencheur SQL est optionnel.

## Modèle d'entrée

```
### Lot N — titre
Pourquoi : …
⚠️ À exécuter manuellement dans Supabase SQL Editor
<bloc SQL>
Retour arrière : …
Code qui en dépend : …
```

## Entrée lot 9 — régime d'impôt par année

Pourquoi : onglet Fiscalité (régime versement libératoire / barème par année).
⚠️ À exécuter manuellement dans Supabase SQL Editor
Fichier : `supabase/20261127-regime-impot-par-annee.sql`
Retour arrière : `delete from parametres where cle like 'regime_impot_%';`
Code qui en dépend : sélecteur de régime par année (Paramètres > Fiscalité), lecture dans Dashboard (salaire net), Trésorerie et simulateur URSSAF.

Questions à trancher avant exécution :
- valeurs par année (2024 barème, 2025 à 2027 versement libératoire) : OK ?
- si une année n'a aucune ligne, faut-il reprendre le régime de l'année précédente ?

## Entrée — fiche projet : contact et source (lot 3, carte « Infos »)

Pourquoi : la maquette projets.html affiche le contact et la source du contact ; la table `projets` n'a pas ces colonnes.
⚠️ À exécuter manuellement dans Supabase SQL Editor
Fichier : `supabase/20261127-projets-contact-source.sql`
Retour arrière : `alter table projets drop column if exists contact, drop column if exists source;`
Code qui en dépend : affichage et édition du contact / de la source dans la fiche projet (non branché tant que non confirmé).

## Entrée — paiements prévisionnels (fiche projet)

Pourquoi : la contrainte `transactions_ca_statut_check` n'accepte que `paye`, `signe`, `en_attente`. Le statut `previsionnel` (paiements sans devis ou sur devis non signé, et échéances récurrentes) serait refusé à l'insertion.
⚠️ À exécuter manuellement dans Supabase SQL Editor
Fichier : `supabase/20261202-statut-previsionnel.sql`
Retour arrière : voir le commentaire en tête du fichier.
Code qui en dépend : `paiement-panel.tsx` (statut forcé à « Prévisionnel » sans devis ou devis non signé), `paiements-devis.tsx`.

À confirmer : si le statut `previsionnel` a déjà été ajouté à la base à la main, ce SQL n'est pas nécessaire (il est idempotent).
