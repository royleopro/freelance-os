-- Couleur, icône et logo par projet
-- Additif et rétrocompatible : colonnes nullables (null = couleur et icône par défaut du type, pas de logo).
-- L'ancienne version continue de fonctionner : elle ignore les nouvelles colonnes.
-- Idempotent : if not exists, on conflict, create or replace.
--
-- Avant de lancer : vérifier que la vue actuelle correspond au fichier versionné
--   select pg_get_viewdef('projets_with_ca'::regclass, true);
-- (définition de référence : supabase/create-vue-projets-with-ca.sql)

-- 1. Colonnes sur projets
alter table projets add column if not exists couleur text;   -- clé de palette ('cyan', 'corail', 'ardoise'…)
alter table projets add column if not exists icone text;     -- nom d'icône lucide, utilisé si pas de logo
alter table projets add column if not exists logo_path text; -- chemin dans le bucket projet-logos

-- 2. Bucket privé pour les logos (accès par URL signée côté app)
insert into storage.buckets (id, name, public)
values ('projet-logos', 'projet-logos', false)
on conflict (id) do nothing;

drop policy if exists "projet_logos_app" on storage.objects;
create policy "projet_logos_app" on storage.objects
  for all to authenticated
  using (bucket_id = 'projet-logos')
  with check (bucket_id = 'projet-logos');

-- 3. Vue projets_with_ca : mêmes colonnes + couleur, icone, logo_path (ajoutées en fin de liste)
create or replace view projets_with_ca as
SELECT
  p.id,
  p.nom,
  p.client,
  p.statut,
  p.type,
  p.tjm,
  p.heures_passees,
  p.date_debut,
  p.deadline,
  p.created_at,
  p.updated_at,
  COALESCE(t_agg.montant_paye, 0) as montant_paye,
  COALESCE(t_agg.montant_signe, 0) as montant_signe,
  COALESCE(t_agg.montant_total, 0) as montant_total,
  COALESCE(d_agg.montant_devis, 0) as montant_devis,
  COALESCE(d_agg.montant_devis, 0) - COALESCE(t_agg.montant_paye, 0) as reste_a_payer,
  p.couleur,
  p.icone,
  p.logo_path
FROM projets p
LEFT JOIN (
  SELECT
    COALESCE(d.projet_id, t.projet_id) as projet_id,
    SUM(CASE WHEN t.statut = 'paye' THEN t.montant ELSE 0 END) as montant_paye,
    SUM(CASE WHEN t.statut = 'signe' THEN t.montant ELSE 0 END) as montant_signe,
    SUM(t.montant) as montant_total
  FROM transactions_ca t
  LEFT JOIN devis d ON t.devis_id = d.id
  GROUP BY COALESCE(d.projet_id, t.projet_id)
) t_agg ON t_agg.projet_id = p.id
LEFT JOIN (
  SELECT
    projet_id,
    SUM(CASE WHEN statut = 'signe' THEN montant_total ELSE 0 END) as montant_devis
  FROM devis
  GROUP BY projet_id
) d_agg ON d_agg.projet_id = p.id;

-- Retour arrière (à ne lancer qu'après le lot final de nettoyage) :
--   create or replace view projets_with_ca as ... (la version de create-vue-projets-with-ca.sql, sans les 3 colonnes)
--   delete from storage.objects where bucket_id = 'projet-logos';
--   delete from storage.buckets where id = 'projet-logos';
--   alter table projets drop column if exists couleur, drop column if exists icone, drop column if exists logo_path;
