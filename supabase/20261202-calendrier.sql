-- Calendrier (lot 10, phase A) — brouillon à valider, NON exécuté
-- Additif : aucune table existante n'est modifiée à part l'ajout d'une colonne nullable.
-- Convention du projet : pas de user_id ni de RLS (comme projets, sessions_heures, devis…).
-- Lien de partage : un par PROJET, stocké dans projets.dispo_token (pas de nouvelle table de liens).

-- 1. Lien de partage par projet (null = pas de lien ; mettre à null pour révoquer)
alter table projets add column if not exists dispo_token text unique;

-- 2. Jours planifiés pour un projet (présentiel / distance, journée ou demi-journée)
create table if not exists calendrier_jours (
  id uuid default gen_random_uuid() primary key,
  projet_id uuid not null references projets(id) on delete cascade,
  date date not null,
  creneau text not null check (creneau in ('jour', 'matin', 'apres_midi')),
  lieu text not null check (lieu in ('presentiel', 'distance')),
  bloque_agenda boolean not null default false, -- phase B ; sans effet tant que Google n'est pas connecté
  note text not null default '',
  google_event_id text,                         -- phase B
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (projet_id, date, creneau)
);
create index if not exists idx_calendrier_jours_date on calendrier_jours (date);

-- RLS activée. Les politiques d'accès sont dans supabase/20261203-calendrier-acces.sql (à exécuter après ce fichier).
alter table calendrier_jours enable row level security;

-- 3. Congés et indisponibilités (propres au freelance, pas rattachés à un projet)
create table if not exists calendrier_conges (
  id uuid default gen_random_uuid() primary key,
  type text not null check (type in ('conges', 'indisponible')),
  date_debut date not null,
  date_fin date not null check (date_fin >= date_debut),
  libelle text not null default '',
  created_at timestamptz default now()
);
create index if not exists idx_calendrier_conges_dates on calendrier_conges (date_debut, date_fin);

alter table calendrier_conges enable row level security;
-- Politiques : supabase/20261203-calendrier-acces.sql

-- Retour arrière :
-- drop table if exists calendrier_conges;
-- drop table if exists calendrier_jours;
-- alter table projets drop column if exists dispo_token;
