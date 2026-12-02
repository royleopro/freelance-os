-- Ajout du statut 'previsionnel' à transactions_ca (paiement prévisionnel : devis non signé ou hors devis)
-- Additif : on élargit la liste autorisée, aucune ligne existante n'est modifiée.
-- Retour arrière : update transactions_ca set statut = 'en_attente' where statut = 'previsionnel';
--                  puis relancer le bloc avec la liste ('paye', 'signe', 'en_attente').

alter table transactions_ca drop constraint if exists transactions_ca_statut_check;
alter table transactions_ca add constraint transactions_ca_statut_check
  check (statut in ('paye', 'signe', 'en_attente', 'previsionnel'));
