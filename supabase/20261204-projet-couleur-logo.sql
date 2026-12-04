-- Couleur, icône et logo par projet
-- Additif et rétrocompatible : colonnes nullables (null = couleur et icône par défaut du type, pas de logo).
-- L'ancienne version continue de fonctionner : elle ignore les nouvelles colonnes.
-- Idempotent : if not exists, on conflict, create or replace.
--
-- Avant de lancer : la vue en base doit toujours être celle de la section 3 (sinon, s'arrêter et redemander)
--   select pg_get_viewdef('projets_with_ca'::regclass, true);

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

-- 3. Vue projets_with_ca : reprise de la définition EN BASE (photo du 4 décembre 2026),
--    avec origine_prospect et montant_previsionnel déjà présents, plus les 3 nouvelles colonnes
--    ajoutées en fin de liste. NE PAS utiliser supabase/create-vue-projets-with-ca.sql : il est périmé.
create or replace view projets_with_ca as
SELECT p.id,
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
    COALESCE(t_agg.montant_paye, 0::numeric) AS montant_paye,
    COALESCE(t_agg.montant_signe, 0::numeric) AS montant_signe,
    COALESCE(t_agg.montant_total, 0::numeric) AS montant_total,
    COALESCE(d_agg.montant_devis, 0::numeric) AS montant_devis,
    COALESCE(d_agg.montant_devis, 0::numeric) - COALESCE(t_agg.montant_paye, 0::numeric) AS reste_a_payer,
    p.origine_prospect,
    COALESCE(t_agg.montant_previsionnel, 0::numeric) AS montant_previsionnel,
    p.couleur,
    p.icone,
    p.logo_path
   FROM projets p
     LEFT JOIN ( SELECT COALESCE(d.projet_id, t.projet_id) AS projet_id,
            sum(CASE WHEN t.statut = 'paye'::text THEN t.montant ELSE 0::numeric END) AS montant_paye,
            sum(CASE WHEN t.statut = 'signe'::text THEN t.montant ELSE 0::numeric END) AS montant_signe,
            sum(CASE WHEN t.statut <> 'previsionnel'::text THEN t.montant ELSE 0::numeric END) AS montant_total,
            sum(CASE WHEN t.statut = 'previsionnel'::text THEN t.montant ELSE 0::numeric END) AS montant_previsionnel
           FROM transactions_ca t
             LEFT JOIN devis d ON t.devis_id = d.id
          GROUP BY (COALESCE(d.projet_id, t.projet_id))) t_agg ON t_agg.projet_id = p.id
     LEFT JOIN ( SELECT devis.projet_id,
            sum(CASE WHEN devis.statut = 'signe'::text THEN devis.montant_total ELSE 0::numeric END) AS montant_devis
           FROM devis
          GROUP BY devis.projet_id) d_agg ON d_agg.projet_id = p.id;

-- Retour arrière (à ne lancer qu'après le lot final de nettoyage) :
--   create or replace view projets_with_ca as ... (la définition ci-dessus, sans les 3 dernières colonnes)
--   delete from storage.objects where bucket_id = 'projet-logos';
--   delete from storage.buckets where id = 'projet-logos';
--   alter table projets drop column if exists couleur, drop column if exists icone, drop column if exists logo_path;
