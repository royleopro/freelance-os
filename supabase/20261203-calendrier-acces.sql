-- Calendrier — accès aux tables (suite de 20261202-calendrier.sql, à exécuter APRÈS lui). NON exécuté.
--
-- Contexte : l'app n'a pas de clé service. Elle lit la base avec la session de l'utilisateur connecté
-- (rôle authenticated). La RLS activée dans 20261202-calendrier.sql bloque donc tout accès sans politique.
-- La page publique /dispo/[token] passe par une fonction, sans lire les tables directement.
--
-- Retour arrière :
--   drop policy if exists "calendrier_jours_app" on calendrier_jours;
--   drop policy if exists "calendrier_conges_app" on calendrier_conges;
--   drop function if exists dispo_publique(text, date, date);

-- 1. Accès de l'utilisateur connecté (app mono-utilisateur, comme le reste du schéma)
drop policy if exists "calendrier_jours_app" on calendrier_jours;
create policy "calendrier_jours_app" on calendrier_jours
  for all to authenticated using (true) with check (true);

drop policy if exists "calendrier_conges_app" on calendrier_conges;
create policy "calendrier_conges_app" on calendrier_conges
  for all to authenticated using (true) with check (true);

-- 2. Page client publique. Renvoie uniquement :
--    - les jours du projet du jeton (créneau + lieu) ;
--    - les créneaux « indisponibles » pour ce client : pris par un autre projet, ou jours de congé.
--    Aucun motif, aucun libellé, aucune note, aucun autre projet. Renvoie null si le jeton n'existe pas.
create or replace function dispo_publique(p_token text, p_debut date, p_fin date)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_projet projets%rowtype;
  v_jours jsonb;
  v_indispo jsonb;
begin
  select * into v_projet from projets where dispo_token = p_token;
  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('date', j.date, 'creneau', j.creneau, 'lieu', j.lieu) order by j.date, j.creneau), '[]'::jsonb)
    into v_jours
    from calendrier_jours j
    where j.projet_id = v_projet.id and j.date between p_debut and p_fin;

  select coalesce(jsonb_agg(s.x order by s.x->>'date', s.x->>'creneau'), '[]'::jsonb)
    into v_indispo
    from (
      select distinct jsonb_build_object('date', j.date, 'creneau', j.creneau) as x
        from calendrier_jours j
        where j.projet_id <> v_projet.id and j.date between p_debut and p_fin
      union
      select distinct jsonb_build_object('date', d::date, 'creneau', 'jour') as x
        from calendrier_conges c,
             generate_series(greatest(c.date_debut, p_debut), least(c.date_fin, p_fin), interval '1 day') d
        where c.date_debut <= p_fin and c.date_fin >= p_debut
    ) s;

  return jsonb_build_object(
    'client', v_projet.client,
    'projet', v_projet.nom,
    'jours', v_jours,
    'indisponibles', v_indispo
  );
end;
$$;

grant execute on function dispo_publique(text, date, date) to anon, authenticated;
