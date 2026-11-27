-- Lot 9 (refonte) — régime d'impôt par année
-- Table parametres = clé/valeur : uniquement des lignes, aucun DDL.
-- Valeurs : 'vl' = versement libératoire, 'bareme' = barème classique.
-- À CONFIRMER par Léo avant exécution (valeurs prises dans la maquette parametres.html).
-- Idempotent : on ne touche pas aux lignes existantes.
insert into parametres (cle, valeur) values
  ('regime_impot_2024', 'bareme'),
  ('regime_impot_2025', 'vl'),
  ('regime_impot_2026', 'vl'),
  ('regime_impot_2027', 'vl')
on conflict (cle) do nothing;
-- Retour arrière : delete from parametres where cle like 'regime_impot_%';
