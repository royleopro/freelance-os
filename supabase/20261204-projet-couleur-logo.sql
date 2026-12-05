-- Couleur et icône par projet
-- Additif et rétrocompatible : colonnes nullables (null = couleur et icône par défaut du type).
-- Ne touche ni à la vue projets_with_ca, ni aux montants. L'ancienne version ignore ces colonnes.
-- Idempotent : if not exists.
-- Les logos (images) feront l'objet d'un SQL séparé, avec leur espace de stockage.

alter table projets add column if not exists couleur text; -- clé de palette ('cyan', 'corail', 'ardoise'…)
alter table projets add column if not exists icone text;   -- nom d'icône lucide, utilisé par défaut

-- Retour arrière (à ne lancer qu'après le lot final de nettoyage) :
--   alter table projets drop column if exists couleur, drop column if exists icone;
