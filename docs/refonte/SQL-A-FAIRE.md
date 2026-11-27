# Journal SQL de la refonte

Claude Code ajoute ici chaque changement SQL, **avant** de continuer le code qui en dépend. Léo coche quand c'est exécuté dans le Supabase SQL Editor.

Rappel : changements additifs, rétrocompatibles, idempotents. La base est partagée avec l'ancienne version.

| Lot | Fichier | Statut |
|---|---|---|
| 9 | `supabase/20261127-regime-impot-par-annee.sql` (à créer au lot 9) | ⏳ prévu |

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

## Modèle d'entrée

```
### Lot N — titre
Pourquoi : …
⚠️ À exécuter manuellement dans Supabase SQL Editor
<bloc SQL>
Retour arrière : …
Code qui en dépend : …
```
