# Prompt — Lot 10 : Calendrier (à copier dans Claude Code)

> Lis `docs/refonte/README.md`, `docs/refonte/LOTS.md` (lot 10) et **`docs/refonte/CALENDRIER.md`** en entier. Fais le **lot 10 — Calendrier**, en **phase A uniquement** (calendrier autonome, voir §6 de CALENDRIER.md). Regarde les captures `docs/refonte/maquettes/captures/calendrier-*.png`, `dashboard-desktop.png` et `dashboard-mobile.png`, puis ouvre `maquettes/calendrier.html` et `maquettes/dashboard.html` dans un navigateur (Playwright) pour les interactions : vues Semaine / Mois / Trimestre, dialog du jour, panneaux Ajouter un jour / Congés / Partager, « Voir comme le client », carte « Cette semaine » et sa navigation.
>
> Crée la branche `refonte/lot-10-calendrier` depuis `refonte`. **Avant de coder** : (1) inspecte le code et les tables existants liés à l'ancien calendrier (`src/app/(dashboard)/…`, `supabase/`, types Supabase) et dis-moi ce qui existe déjà ; (2) résume ce que tu comptes faire ; (3) donne le SQL à prévoir selon le protocole du README et **arrête-toi** jusqu'à ma confirmation « SQL exécuté ».
>
> Ce que tu construis : la page `/calendrier` (header collant, filtres, 3 cartes, 3 vues, dialog du jour, panneaux, AlertDialogs de suppression), la page client publique `/dispo/[token]` (route serveur, aucune authentification, ne divulgue **que** les jours du client et la mention « Indisponible »), la carte **« Cette semaine »** du Dashboard (réutilise le même composant de bandes), l'entrée « Calendrier » dans la navigation (entre Heures et Trésorerie sur desktop ; dans « Plus » sur mobile), et la logique de calcul (jours consacrés / congés / jours libres) dans `src/lib/calendrier.ts` avec des **tests unitaires** : week-ends comptés dans « consacrés » mais pas dans « libres », plages qui sautent les week-ends, pas de chevauchement, congés refusés sur des jours planifiés.
>
> Règles à ne pas enfreindre : aucun jour férié automatique ; **aucune fonction de demande de jours par les clients** ; pas de légende sous la grille ; pas de libellés AM/PM dans les cellules ; heures/jours formatés à la française (`17,5 j`) ; tokens uniquement ; `DatePicker` du lot 1 (jamais le picker natif) ; dark par défaut ; mobile validé à 390 px.
>
> **Hors de ce lot** : phase B (Google Agenda) et phase C (cal.com). Stocke `bloque_agenda` mais sans effet externe, masque l'interrupteur « Événements Google » tant que Google n'est pas connecté. N'écris aucune ligne d'intégration sans mon accord. Ne supprime rien de l'existant.
>
> À la fin : PR vers `refonte` avec captures avant/après, écarts avec la maquette, section `🗄️ SQL`, et la liste des points ouverts du §9 de CALENDRIER.md.

---

# Prompt — Phase B : Google Agenda (après validation de la phase A)

> Lis `docs/refonte/CALENDRIER.md` §5 et §6. Fais la **phase B** sur une branche `refonte/lot-10b-google-agenda`. Commence par me proposer (sans coder) la carte « Intégrations » dans Paramètres, cohérente avec l'onglet Qonto, et le plan OAuth (scopes minimaux `calendar.events` + `calendar.readonly`, stockage chiffré du refresh token, aucune clé côté navigateur). Puis : lecture des événements de la période affichée (informatif, jamais bloquant), création/mise à jour/suppression des événements « occupé » selon les règles §5 (présentiel toujours, distance si l'interrupteur est coché), propriété étendue privée `freelanceOsEntryId` pour ignorer nos propres événements à la lecture, gestion de l'expiration du token et de l'état « déconnecté » (bandeau + bouton Reconnecter). SQL selon le protocole.

---

# Phase C : cal.com (ne pas coder sans accord — notes de recherche)

Architecture visée : **Google Agenda = pivot**. L'app y pousse les événements bloquants ; cal.com lit Google pour les indisponibilités.

Pistes pour qu'un client ne voie que ses créneaux : un **schedule cal.com par client** (`POST /v2/schedules` : `name`, `timeZone`, `isDefault`, `availability`, `overrides` avec `date`, `startTime`, `endTime`) et un **type d'événement par client** relié via `scheduleId` (`POST /v2/event-types`). L'en-tête `cal-api-version` est obligatoire.

**Non vérifié — à tester avant de promettre quoi que ce soit** :
1. Un `override` peut-il marquer un jour entièrement indisponible ?
2. L'API v2 est-elle utilisable sur l'offre gratuite ?
3. cal.com ignore-t-il bien les événements Google « disponible » (transparents) ?
4. Offre gratuite = 1 utilisateur (types d'événements illimités, Google Calendar, webhooks) ; Teams = 12 $/utilisateur/mois facturé annuellement (16 $ au mois). Un lien « Réserver sur cal.com » dans la fenêtre « Partager » est envisagé mais **non maquetté**.
