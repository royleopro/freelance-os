# Ajout au Calendrier : « Jours à placer »

Le Calendrier est déjà intégré. Cette tâche ajoute **une seule fonctionnalité** : les jours à placer. Ne touche à rien d'autre dans le Calendrier.

Lis `docs/refonte/CALENDRIER.md` §2 bis. Regarde `maquettes/captures/calendrier-aplacer-mois.png`, `calendrier-aplacer-mobile.png`, `calendrier-ovTp.png`, `calendrier-ovTpE.png` et `calendrier-ovPanel-aplacer.png`. Ouvre `maquettes/calendrier.html` dans un navigateur : les jours à placer sont le bandeau au-dessus de la grille et ses deux panneaux.

## Besoin
Léo s'engage parfois sur un nombre de jours pour un client sans savoir quand (ex. RATP : 40 j sur janvier–juin 2027, Nexpublica : 3 j par mois). Ces jours doivent compter dans les totaux et se déduire des jours libres, sans avoir de date.

## Modèle
- Un **engagement** = un projet + une plage de mois + un nombre de jours **par mois, répartis à la main** (pas de lissage automatique).
- Source : pré-rempli depuis un **devis** (jours + plage), ou saisie manuelle. Toujours modifiable dans le calendrier.
- Un seul engagement par projet et par mois (sinon erreur « … a déjà des jours à placer sur ces mois »).
- `reste(mois) = max(0, jours_prévus − jours_posés_pour_ce_projet_dans_ce_mois)`.
- Les mois entièrement passés sont ignorés (ni reste, ni déduction).

## À faire
1. **SQL d'abord** : lis `SQL-A-FAIRE.md` (entrée jours à placer : `calendrier_engagements`, `calendrier_engagements_mois`, et `date_debut` / `date_fin` sur `devis`). Vérifie les noms réels des tables et les colonnes de devis déjà existantes, adapte, donne-moi le SQL et **arrête-toi** jusqu'à ma confirmation « SQL exécuté ».
2. **Logique** dans `src/lib/calendrier.ts`, avec tests unitaires : reste par mois, mois passés ignorés, un seul engagement par projet et par mois, demi-journées, jours libres négatifs possibles.
3. **Cartes** (vues Mois et Trimestre) : « Jours consacrés » = posés + reste à placer, sous-titre « dont X j à venir · Y j à placer ». « Jours libres » = libres − reste à placer, sous-titre « … · après Y j à placer », en couleur destructive si négatif (« plus de jours à placer que de jours libres »). En **vue Semaine**, les cartes ne déduisent rien. Les cartes ignorent le filtre client, le bandeau le respecte.
4. **Bandeau « À placer »** en haut de la carte de la grille : une pastille par engagement (couleur, nom, « 6 j à placer · sur 8 j », barre de progression, ou « ✓ Complet »), lien « Gérer ». Un clic sur une pastille ouvre « Ajouter un jour » avec le projet et le premier jour ouvré libre du premier mois avec un reste.
5. **Panneau « Ajouter un jour »** : aide sous le champ Projet (« Il reste 6 j à placer pour RATP en janvier. »), et suffixe du toast (« · reste 5 j à placer en janvier » / « · janvier complet »).
6. **Panneaux** « Jours à placer » (liste) et « Ajouter / Modifier » (Projet, Devis, Du/Au, Total, « Répartir équitablement » par pas de 0,5, grille par mois, résumé « Réparti : 40 j sur 40 j »), suppression par AlertDialog. Messages et validations exacts dans CALENDRIER.md §2 bis.
7. **Devis** : ajoute la plage optionnelle (début / fin) au panneau de création et de modification du devis, pour le pré-remplissage. Signale-le dans la PR comme petit ajout.

## Contraintes
- Les jours à placer n'ont pas de date : **rien dans Google Agenda ou cal.com, rien sur la page client `/dispo/[token]`, rien dans la carte « Cette semaine »** du Dashboard.
- Tokens uniquement. Couleur de client : token `chart-N`, il n'y a que 5 tokens, signale-moi si un 6e client en a besoin.
- Mobile validé à 390 px sans débordement horizontal.
- Ne supprime rien de l'existant.

## À la fin
Branche `refonte/lot-10c-jours-a-placer`, PR vers `refonte` avec captures, écarts avec la maquette et section `🗄️ SQL`.
