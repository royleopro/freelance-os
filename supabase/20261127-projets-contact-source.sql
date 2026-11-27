-- Refonte — fiche projet (maquette projets.html, carte « Infos »)
-- Ajoute le contact et la source du contact (projets externes : réseau, Malt, LinkedIn…).
-- Additif et idempotent. Non exécuté : en attente de confirmation de Léo.
alter table projets add column if not exists contact text;
alter table projets add column if not exists source text;
-- Retour arrière : alter table projets drop column if exists contact, drop column if exists source;
