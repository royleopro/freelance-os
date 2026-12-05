-- Logo par projet
-- Additif et rétrocompatible : colonne nullable (null = pas de logo, on affiche couleur et icône).
-- Bucket public : le logo s'affiche par simple URL. Écriture et suppression réservées aux utilisateurs connectés.
-- Idempotent : if not exists, on conflict, et création de règle seulement si elle n'existe pas (aucune suppression).

alter table projets add column if not exists logo_path text; -- chemin du fichier dans le bucket projet-logos

insert into storage.buckets (id, name, public)
values ('projet-logos', 'projet-logos', true)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'projet-logos lecture') then
    create policy "projet-logos lecture" on storage.objects for select
      using (bucket_id = 'projet-logos');
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'projet-logos ajout') then
    create policy "projet-logos ajout" on storage.objects for insert
      to authenticated with check (bucket_id = 'projet-logos');
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'projet-logos modification') then
    create policy "projet-logos modification" on storage.objects for update
      to authenticated using (bucket_id = 'projet-logos');
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'projet-logos suppression') then
    create policy "projet-logos suppression" on storage.objects for delete
      to authenticated using (bucket_id = 'projet-logos');
  end if;
end $$;

-- Retour arrière (à ne lancer qu'après le lot final de nettoyage, jamais dans le même passage) :
--   delete from storage.objects where bucket_id = 'projet-logos';
--   delete from storage.buckets where id = 'projet-logos';
--   drop policy "projet-logos lecture" on storage.objects;
--   drop policy "projet-logos ajout" on storage.objects;
--   drop policy "projet-logos modification" on storage.objects;
--   drop policy "projet-logos suppression" on storage.objects;
--   alter table projets drop column logo_path;
