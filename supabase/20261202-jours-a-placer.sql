-- Calendrier — jours à placer (§2 bis de CALENDRIER.md). Brouillon à valider, NON exécuté.
-- Additif : deux tables nouvelles, et des colonnes optionnelles sur devis (déjà utilisées par l'application).
-- Un engagement n'a pas de date : rien ici n'est envoyé à Google Agenda ni à la page client.
--
-- Retour arrière :
--   drop table if exists calendrier_engagements_mois;
--   drop table if exists calendrier_engagements;

-- 0. Plage optionnelle sur le devis, pour le pré-remplissage (déjà écrite par l'application : no-op si présente)
alter table devis add column if not exists date_debut date;
alter table devis add column if not exists date_fin date;

-- 1. Engagement : un projet, une plage de mois, un total de jours
create table if not exists calendrier_engagements (
  id uuid default gen_random_uuid() primary key,
  projet_id uuid not null references projets(id) on delete cascade,
  devis_id uuid references devis(id) on delete set null,
  source text not null default 'manuel' check (source in ('devis', 'manuel')),
  mois_debut date not null,                 -- premier jour du mois
  mois_fin date not null check (mois_fin >= mois_debut),
  total_jours numeric(6,1) not null default 0 check (total_jours >= 0),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists idx_calendrier_engagements_projet on calendrier_engagements (projet_id);

-- 2. Répartition par mois, saisie à la main. Un seul engagement par projet et par mois (unique projet_id + mois).
create table if not exists calendrier_engagements_mois (
  id uuid default gen_random_uuid() primary key,
  engagement_id uuid not null references calendrier_engagements(id) on delete cascade,
  projet_id uuid not null references projets(id) on delete cascade,
  mois date not null,                       -- premier jour du mois
  jours numeric(5,1) not null default 0 check (jours >= 0 and (jours * 2) = floor(jours * 2)), -- pas de 0,5
  unique (projet_id, mois)
);
create index if not exists idx_calendrier_engagements_mois_engagement on calendrier_engagements_mois (engagement_id);

-- 3. RLS : activée, accès pour l'utilisateur connecté (même schéma que les tables du calendrier)
alter table calendrier_engagements enable row level security;
alter table calendrier_engagements_mois enable row level security;

drop policy if exists "calendrier_engagements_app" on calendrier_engagements;
create policy "calendrier_engagements_app" on calendrier_engagements
  for all to authenticated using (true) with check (true);

drop policy if exists "calendrier_engagements_mois_app" on calendrier_engagements_mois;
create policy "calendrier_engagements_mois_app" on calendrier_engagements_mois
  for all to authenticated using (true) with check (true);
