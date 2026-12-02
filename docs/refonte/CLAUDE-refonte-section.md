
## Refonte (novembre 2026)

La refonte de l'interface est documentée dans `docs/refonte/` : `README.md` (règles), `LOTS.md` (découpage), `SQL-A-FAIRE.md` (journal SQL), `maquettes/` (pages HTML de référence).

- Ne jamais pousser sur `main`. Travailler sur `refonte/lot-N-nom`, PR vers `refonte`. `legacy/pre-refonte` est la version d'avant refonte, à ne pas modifier.
- **Signaler tout changement SQL possible** au début de chaque lot et dans la PR (section « 🗄️ SQL »), même minime, selon le protocole du README. Aucune exécution de SQL : fichier dans `supabase/`, entrée dans `docs/refonte/SQL-A-FAIRE.md`, puis attendre la confirmation de Léo.
- Heures affichées en `2h18`, saisies en heures + minutes. Montants masquables. Contrôles de 40 px.
