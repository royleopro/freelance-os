# Journal SQL de la refonte

Claude Code ajoute ici chaque changement SQL, **avant** de continuer le code qui en dépend. Léo coche quand c'est exécuté dans le Supabase SQL Editor.

Rappel : changements additifs, rétrocompatibles, idempotents. La base est partagée avec l'ancienne version.

| Lot | Fichier | Statut |
|---|---|---|
| 9 | `supabase/20261127-regime-impot-par-annee.sql` | ⏸️ reporté par Léo (non exécuté, à reprendre plus tard) |
| fiche projet | `supabase/20261202-statut-previsionnel.sql` | ⏳ à exécuter (statut `previsionnel` dans la contrainte) |
| 10 | `supabase/20261202-calendrier.sql` (à créer au lot 10) | ⏳ prévu |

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

## Changement prévu : Calendrier (lot 10)

Tables **nouvelles** (additif, rétrocompatible). **Avant d'écrire le fichier** : lister les tables existantes liées à l'ancien calendrier et adapter les noms si collision. Vérifier aussi la table des projets / clients (nom de la clé étrangère, présence d'une table `clients`) et adapter `projet_id` / `client` en conséquence.

```sql
-- Jours dédiés à un client
create table if not exists calendrier_jours (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  projet_id uuid not null references projets(id) on delete cascade,
  date date not null,
  creneau text not null check (creneau in ('jour','matin','apres_midi')),
  lieu text not null check (lieu in ('presentiel','distance')),
  bloque_agenda boolean not null default false, -- le présentiel est traité comme bloquant côté code
  note text,
  google_event_id text,                          -- renseigné en phase B
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date, creneau)
);
create index if not exists calendrier_jours_date_idx on calendrier_jours (user_id, date);

-- Congés / indisponibilités
create table if not exists calendrier_conges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('conges','indisponible')),
  date_debut date not null,
  date_fin date not null check (date_fin >= date_debut),
  libelle text,
  created_at timestamptz not null default now()
);

-- Liens de partage (un par client). Le jeton est la seule clé d'accès publique.
create table if not exists calendrier_liens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client text not null,                 -- adapter : client_id si une table clients existe
  token text not null unique,           -- >= 32 caractères aléatoires (ex. encode(gen_random_bytes(24),'hex'))
  actif boolean not null default true,
  derniere_ouverture timestamptz,
  created_at timestamptz not null default now()
);

alter table calendrier_jours   enable row level security;
alter table calendrier_conges  enable row level security;
alter table calendrier_liens   enable row level security;
-- politiques (une par table, mêmes que le reste de l'app) :
create policy "calendrier_jours_owner"  on calendrier_jours  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "calendrier_conges_owner" on calendrier_conges for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "calendrier_liens_owner"  on calendrier_liens  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Retour arrière : drop table calendrier_liens, calendrier_conges, calendrier_jours;
```

Notes :
- `create policy` n'est pas idempotent : l'entourer de `drop policy if exists … ;` avant chaque création.
- Les **demi-journées** : l'unicité `(date, creneau)` n'empêche pas `jour` + `matin` le même jour. Cette règle est vérifiée dans le code (`calendrier.ts`) ; un déclencheur SQL est optionnel, à proposer à Léo.
- La page publique `/dispo/[token]` **ne lit pas** via le client navigateur : route serveur avec clé service, qui renvoie uniquement les jours du client du jeton et les dates « indisponibles » sans cause ni libellé.
- **Phase B (Google)** : tables supplémentaires (connexion OAuth chiffrée, canal de notification) à proposer dans une entrée séparée, après validation de Léo. Ne pas les inclure dans le fichier du lot 10.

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
