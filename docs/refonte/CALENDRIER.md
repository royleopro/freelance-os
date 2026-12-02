# Spec — Calendrier (lot 10) et aperçu « Cette semaine » du Dashboard

Maquettes : `maquettes/calendrier.html` (page) et `maquettes/dashboard.html` (carte « Cette semaine »). **Regarder d'abord** `maquettes/captures/calendrier-*.png` et `dashboard-desktop.png` / `dashboard-mobile.png`. Jours à placer : `calendrier-aplacer-mois.png`, `calendrier-aplacer-mobile.png`, `calendrier-ovTp.png`, `calendrier-ovTpE.png`, `calendrier-ovPanel-aplacer.png`.

> Le Calendrier **revient dans le périmètre** : il était « hors périmètre » dans les premières versions du README. La page actuelle (si elle existe encore dans `src/app/(dashboard)/`) n'est **pas** une référence fonctionnelle : on reconstruit à partir de la maquette, on n'y touche pas et on ne la supprime pas. Avant de coder, lire le code et les tables existantes liés au calendrier pour éviter les collisions de noms (voir « SQL »).

## 1. À quoi ça sert

Léo réserve des **jours (ou demi-journées) dédiés à un client**. Ces jours servent à :
1. planifier sa charge (jours consacrés / congés / jours libres) ;
2. **partager un lien de disponibilités par client** (le client voit ses jours, le reste = « Indisponible ») ;
3. (phase 2) se synchroniser avec **Google Agenda**, qui sert de pivot pour **cal.com** (réservation de rendez-vous).

La page s'appelle **« Calendrier »** (menu, titre, `<title>`). Les pages client s'appellent « Disponibilités de <Client> ».

## 2. Modèle métier (règles à respecter à la lettre)

- Une **entrée** = un projet + une date + un créneau (`jour` | `matin` | `apres_midi`) + un lieu (`presentiel` | `distance`) + une note privée + `bloque_agenda`.
- Valeur : journée = 1, demi-journée = 0,5.
- **Pas de chevauchement** : un jour entier exclut tout autre créneau ; matin et après-midi peuvent appartenir à deux projets différents. Message d'erreur : « Ce créneau est déjà pris par <Projet>. »
- **Week-ends** : on peut poser un jour ou une demi-journée un samedi/dimanche. Ils comptent dans « Jours consacrés » et dans les totaux par client, **mais jamais dans « Jours libres »**. Les plages « du … au … » **sautent les week-ends** et les créneaux déjà pris (message : « N ignoré(s), déjà pris »).
- **Pas de jours fériés** dans l'app : Léo les saisit lui-même en congés quand il ne travaille pas (généralement il les travaille). Ne pas intégrer de calendrier de fériés.
- **Congés** : période `du … au …`, type `Congés` ou `Indisponible`, libellé privé. Impossible de poser des congés sur une période qui contient déjà des jours dédiés (« N jours déjà planifiés sur cette période. Déplace-les ou supprime-les d'abord. »). Impossible de poser un jour dédié sur un jour de congé (« Ce jour n'est pas disponible »).
- Les congés ne sont **jamais** montrés aux clients, seulement « Indisponible ».
- **Pas de demandes de jours par les clients** en v1 : le client voit, il ne demande rien. Ne rien construire autour (ni formulaire, ni statut « en attente »).

### Cartes de la page (période affichée)
| Carte | Calcul |
|---|---|
| **Jours consacrés** | jours posés (valeurs des entrées de la période, week-ends inclus) **+ jours à placer restants** (§2 bis). Sous-titre : « dont X j à venir · Y j à placer » |
| **Congés** | nombre de jours ouvrés (lun–ven) couverts par des congés, sur la période. « N jour(s) de congé posé(s) » |
| **Jours libres** | jours ouvrés non en congé de la période, **à partir d'aujourd'hui**, moins la valeur des entrées, **moins les jours à placer restants**. Sous-titre : « à partir d'aujourd'hui · après Y j à placer ». Peut devenir **négatif** (affiché en couleur destructive, « plus de jours à placer que de jours libres ») : c'est le signal de sur-engagement. Les week-ends sont exclus |

Formats : jours en `17,5 j` (virgule, jamais de point).

## 2 bis. Jours à placer (engagements sans dates)

Léo sait parfois qu'il doit un nombre de jours à un client sur une période sans savoir encore quand. Exemples : **RATP, 40 j signés sur janvier–juin 2027** ; **Nexpublica, 3 j par mois**. Ces jours doivent **compter dans le décompte** et se **déduire des jours libres**, sans avoir de date.

**Modèle** : un *engagement* = un projet (client) + une plage de mois + un **nombre de jours par mois, répartis à la main par Léo** (pas de lissage automatique). Source : **pré-rempli depuis un devis** (jours + plage) **ou saisi à la main**, toujours modifiable dans le calendrier. Un seul engagement par projet et par mois (sinon erreur « … a déjà des jours à placer sur ces mois »).

**Calcul** pour un mois M et un engagement : `reste(M) = max(0, jours_prévus(M) − jours_posés_pour_ce_projet_dans(M))`, où « posés » = somme des valeurs (1 / 0,5) des entrées du projet datées dans M.
- Les **mois entièrement passés** (dernier jour < aujourd'hui) sont **ignorés** : pas de reste, pas de déduction. Les jours non placés d'un mois écoulé sont considérés perdus ; Léo corrige l'engagement s'il veut les reporter.
- Le mois en cours compte en entier (le reste doit tenir dans les jours libres restants).
- **Vue Mois et Trimestre** : le reste de chaque mois de la période est déduit de « Jours libres » et ajouté à « Jours consacrés ».
- **Vue Semaine** : les cartes ne tiennent **pas** compte des jours à placer (ils sont mensuels, pas hebdomadaires) ; le bandeau, lui, affiche le reste **du mois** (« janvier 2027 · sur le mois »).
- Le filtre « Tous les clients » filtre le bandeau, **pas** les cartes (comme aujourd'hui).

**Bandeau « À placer »** : en haut de la carte de la grille. Titre + portée (« novembre 2026 », « janv. 2027 – mars 2027 ») + lien **Gérer**. Une pastille par engagement concerné : pastille de couleur + nom + « **6 j** à placer · sur 8 j » + fine barre de progression ; si tout est posé : « ✓ Complet » (pastille inerte). **Clic sur une pastille** = ouvre « Ajouter un jour » avec le projet pré-rempli et la date = premier jour ouvré entièrement libre du premier mois qui a un reste (à partir d'aujourd'hui). Aucun engagement dans la période : « Rien à placer sur cette période. »

**Panneau « Ajouter un jour »** : sous le champ Projet, une aide « Il reste 6 j à placer pour RATP en janvier. » (ou « … les 8 j de janvier sont déjà placés. »). Après ajout, le toast ajoute « · reste 5 j à placer en janvier » / « · janvier complet ».

**Panneau « Jours à placer »** (lien Gérer ; Sheet) : une carte par engagement (nom, source « Devis … · 40 j » ou « Saisie manuelle », plage, total, « N j posés », barre) avec crayon ; bouton « Ajouter des jours à placer ».
**Panneau « Ajouter / Modifier des jours à placer »** (Sheet empilé) : Projet*, **Devis** (liste des devis du projet, ou « Saisie manuelle » ; choisir un devis pré-remplit plage + total + répartition équitable, avec la note « Pré-rempli depuis le devis… Tu peux ajuster »), Du* / Au* (mois), **Total (jours)** + bouton « **Répartir équitablement** » (par pas de 0,5, le reste va aux premiers mois), **Répartition par mois** (un champ par mois, avec « N j déjà posés » en petit), résumé « Réparti : 40 j sur 40 j » (vert si égal, rouge sinon : « il reste X j à répartir » / « X j de trop »). Validation : jours ≥ 0 par pas de 0,5, au moins 1 jour, pas de chevauchement avec un autre engagement du même projet. Suppression par AlertDialog : « Les jours déjà posés restent en place. Seuls les jours non encore placés disparaissent du décompte. »

**Ce qui n'en dépend pas** : les jours à placer n'ont pas de date, donc ils **ne créent rien dans Google Agenda**, ne bloquent rien dans cal.com, et **ne sont jamais visibles du client** (page `/dispo/[token]`). Ils ne comptent pas non plus dans la carte « Cette semaine » du Dashboard (qui montre des jours datés).

**Dépendance Devis (lot 4)** : le devis doit porter une **plage optionnelle** (début / fin ou « nombre de mois ») en plus du nombre de jours. Si le lot 4 est déjà livré, ajouter ces deux champs optionnels au panneau de création/modification du devis (petit ajout, à signaler) ; sinon les inclure au lot 4. Sans plage sur un devis, l'engagement se saisit à la main.

## 3. La page (voir captures `calendrier-*`)

- **Header** collant : titre « Calendrier », œil (masquer les montants, comme partout), boutons **Partager**, **Ajouter des congés**, **Ajouter un jour** (principal). Sur mobile, règles communes du README (header 1 ligne, bouton + flottant avec feuille « Actions rapides » : Ajouter un jour / Ajouter des congés / Partager).
- **Barre de filtres** : précédent / sélecteur de période (popover) / suivant · « Aujourd'hui » · filtre **« Tous les clients »** · interrupteur **« Événements Google »** (affiche/masque les événements Google, voir §6).
- **Sélecteur de période** : 3 vues **Semaine**, **Mois**, **Trimestre** + navigation. Défaut : Mois.
- **Vue Mois** : grille lun→dim. Chaque cellule : numéro du jour, une bande par créneau (matin en haut, après-midi en bas, **sans libellé AM/PM** : la position suffit), couleur du client via token chart, icône présentiel (bâtiment) / distance (portable). Jour libre = emplacement vide en pointillés ; congés = hachures + libellé ; week-end = pointillés. Jour courant : pastille primary. Pas de légende sous le calendrier (volontairement retirée).
- **Vue Semaine** : mêmes cellules mais **hautes** (on a la place), avec les événements Google en pastilles.
- **Vue Trimestre** : 3 mini-mois, clic sur un mois → vue mois.
- **Mobile** : la grille mois reste une grille (7 colonnes compactes), les pastilles d'événements Google sont masquées au profit d'un petit compteur ; le détail passe par le dialog du jour.
- **Clic sur une cellule** : ouvre le **dialog du jour** (info = Dialog, règle du README) : créneaux + client + lieu + note + mention « Bloqué dans Google Agenda · non réservable sur cal.com » ou « Non bloqué… », puis la liste des événements Google du jour (« Informatif : ne bloque pas tes disponibilités »). Bouton crayon → panneau de modification. Clic sur la bande d'un créneau précis → ce créneau ; clic sur un jour vide → panneau « Ajouter un jour » pré-rempli.
- **Panneau « Ajouter / Modifier un jour »** (Sheet) : Projet* (select, projets externes ; les projets internes comme « Com freelance » sont autorisés mais non partageables), Durée* (Journée / Matin / Après-midi, segmenté), Lieu* (Présentiel / À distance), interrupteur **« Bloquer dans Google Agenda »** (voir §5), Date* + « Jusqu'au (optionnel) » (champs date **personnalisés**, jamais le picker natif — composant `DatePicker` du lot 1), Note (privée). Pied : Supprimer (AlertDialog) à gauche en mode édition, Annuler / Ajouter à droite. Toast : « 3 jours ajoutés · Suriia (1 ignoré, déjà pris) · bloqué dans Google Agenda ».
- **Panneau « Ajouter / Modifier des congés »** : Type, Du*, Au*, Libellé (privé). Suppression par AlertDialog.
- **Panneau « Partager mes disponibilités »** : une carte par client ayant au moins un projet externe : interrupteur « lien actif », URL en lecture seule + **Copier**, « **Voir comme le client** » (ouvre la vue client), « **Régénérer le lien** » (AlertDialog, l'ancien lien meurt), désactivation par AlertDialog. Sous-titre de la carte : « Jamais ouvert » / « Ouvert il y a … ». Note de confidentialité en pied.
- **Vue client** (`/dispo/[token]`, **page publique, sans authentification**) : titre « Disponibilités de <Client> », navigation par mois, lecture seule, ses jours en couleur (créneau + lieu), tout le reste en hachures « Indisponible ». Légende minimale : « Jours dédiés à vous · Indisponible · Présentiel · À distance ». Total « N jours dédiés à <Client> » du mois affiché. Dans la grille : ses créneaux libellés « Pour vous » (+ icône du lieu), tout créneau pris par un autre client **ou** un congé = « Indisponible » (hachures, indiscernables entre eux), jours libres et week-ends = vides. Captures : `calendrier-client-desktop.png` / `-mobile.png` (ouvrir `calendrier.html#client=gid`). L'URL affichée dans la maquette (`app.freelanceos.fr/c/…`) est illustrative : la vraie route est `/dispo/[token]`.

## 4. Carte « Cette semaine » (Dashboard)

Carte pleine largeur ajoutée sous les cartes existantes (maquette `dashboard.html`) :
- Titre « Cette semaine » + plage « 30 nov. – 4 déc. 2026 », boutons ‹ Aujourd'hui › et lien **« Ouvrir le calendrier »**.
- Colonnes lun→ven (le week-end n'apparaît **que** s'il contient une entrée). Chaque colonne : jour, créneaux matin/après-midi en bandes colorées par client (nom + icône lieu, note si présente), « Libre » en pointillés, congés hachurés, pastilles gris discret pour les événements Google (heure + titre).
- Pied : « X j consacrés · Y j libres · total par client » (mêmes règles de calcul qu'au §2, restreintes à la semaine affichée).
- Aucune information dupliquée avec les autres cartes ; aucune action d'édition ici (lecture seule, le lien mène à la page Calendrier).
- Mobile : les jours s'empilent en liste verticale (créneaux côte à côte dans chaque jour), boutons de navigation sur leur propre ligne.
- Réutiliser le **même composant** de rendu des bandes que la page Calendrier (pas de copie).

## 5. Règles de blocage Google Agenda / cal.com (décision finale)

1. **Présentiel** → crée **toujours** un événement « occupé » dans Google Agenda sur le créneau (journée entière si `jour`, 9h–13h / 14h–18h si demi-journée — à confirmer avec Léo, voir « Points ouverts »). Donc **non réservable** sur cal.com. Dans le panneau, l'interrupteur « Bloquer dans Google Agenda » est coché et **désactivé**.
2. **Distance** → interrupteur **« Bloquer dans Google Agenda »**, **décoché par défaut**. Coché : même événement qu'au 1. Décoché : rien dans Google, le créneau reste réservable sur cal.com.
3. **Les événements Google affichés dans l'app ne bloquent jamais rien** : ni les disponibilités partagées, ni les stats, ni la pose d'un jour. Affichage informatif uniquement.
4. Conséquence assumée : un client qui a un jour dédié **en présentiel** ne pourra pas réserver ce créneau via cal.com.
5. Les événements créés par l'app dans Google portent une propriété étendue (`extendedProperties.private.freelanceOsEntryId`) pour ne **pas** être ré-importés comme événements « Google » dans le calendrier.

## 6. Phasage recommandé (ne pas tout faire d'un coup)

- **Phase A — Calendrier autonome** (à faire en premier, aucune dépendance externe) : tables, page, panneaux, cartes, filtres, **jours à placer (§2 bis)**, partage par lien + page client publique, carte Dashboard. Le champ `bloque_agenda` est stocké mais sans effet externe ; l'interrupteur « Événements Google » est masqué tant que Google n'est pas connecté.
- **Phase B — Google Agenda** : connexion OAuth (onglet « Intégrations » de Paramètres, **non maquetté** : Claude Code propose une carte cohérente avec l'onglet Qonto et la soumet à Léo avant de la coder), lecture des événements de la période affichée (affichage informatif), écriture/suppression des événements « occupé » selon §5, ignorer les événements créés par l'app.
- **Phase C — cal.com** : à traiter dans un lot séparé après validation de Léo. Pistes et **points non vérifiés** dans `PROMPT-CALENDRIER.md` (section « cal.com »). Ne rien coder sans accord.

## 7. SQL (🗄️ à signaler, voir protocole du README)

Voir `SQL-A-FAIRE.md` (entrée « Lot 10 — Calendrier »). Principes : tables **nouvelles** et préfixées pour ne pas heurter l'ancien calendrier ; RLS activée avec politique `user_id = auth.uid()` ; la **page client publique ne lit jamais la base avec le client navigateur** : route serveur avec clé service, qui ne renvoie que (a) les jours du client concerné, (b) la liste des dates « indisponibles » **sans** cause, jamais de note, de congé nommé ni d'autre client.

## 8. États, accessibilité, mobile

- États : squelette de la grille, vide (« Aucun jour planifié sur cette période » + bouton Ajouter un jour), erreur (voir `etats.html`), lien client invalide/désactivé (page 404 sobre : « Ce lien n'est plus actif »).
- Cellules = `<button>` avec `aria-label` complet (« jeudi 26 novembre, Get It Done, présentiel, 2 événements dans l'agenda »). Focus visible, Échap ferme la pile de dialogs, interrupteurs = `role="switch"`.
- Mobile 390 px : `document.documentElement.scrollWidth <= 390`, panneaux en feuilles du bas, tout comme le reste de la refonte.
- Tokens uniquement (règle du README). Couleur d'un client = token `chart-N` attribué par projet ; si plus de 5 clients, signaler et proposer des tokens supplémentaires.

## 9. Points ouverts à confirmer avec Léo avant la phase B

1. Horaires des événements « occupé » pour les demi-journées (proposition : 9h–13h et 14h–18h) et fuseau Europe/Paris.
2. Un lien de partage par **client** ou par **projet** (selon qu'une table `clients` existe) : la maquette montre un lien par client regroupant ses projets.
3. Où vit la connexion Google/cal.com dans Paramètres (nouvel onglet « Intégrations » proposé).
