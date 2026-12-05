export type ProjetStatut = "en_cours" | "cloture" | "pas_signe" | "prospection";
export type ProjetType = "client" | "interne" | "prospect";

export type Etiquette =
  | "projet"
  | "prospection"
  | "wireframe"
  | "communication"
  | "design ui"
  | "réunion"
  | "analyse"
  | "organisation"
  | "administration"
  | "brainstorming"
  | "formation"
  | "tests utilisateurs"
  | "design system"
  | "prototypage"
  | "mail/discussion"
  | "study case"
  | "facturation"
  | "graphisme"
  | "outillage"
  | "design thinking"
  | "maintenance"
  | "benchmark"
  | "veille"
  | "retouches UI/UX"
  | "code"
  | "autre";

export interface Projet {
  id: string;
  nom: string;
  client: string;
  statut: ProjetStatut;
  type: ProjetType;
  tjm: number;
  heures_passees: number;
  date_debut: string | null;
  deadline: string | null;
  description: string | null;
  couleur: string | null; // clé de palette, voir lib/projet-couleur.ts ; null = couleur du type
  icone: string | null;   // nom d'icône lucide ; null = icône du type
  logo_path: string | null; // chemin dans le bucket projet-logos ; prioritaire sur couleur et icône
  created_at: string;
  updated_at: string;
  // Computed from projets_with_ca view
  montant_paye: number;
  montant_signe: number;
  montant_total: number;
  montant_devis: number;
  reste_a_payer: number;
}

export type DevisStatut = "en_cours" | "signe" | "refuse";
export type DevisStatutHeures = "en_cours" | "cloture";

export interface Devis {
  id: string;
  projet_id: string | null;
  libelle: string;
  montant_total: number;
  jours_signes: number;
  statut: DevisStatut;
  date_signature: string | null;
  date_debut: string | null;
  date_fin: string | null;
  qonto_id: string | null;
  source: string;
  created_at: string;
  base_journee: number;
  statut_heures: DevisStatutHeures;
  date_cloture: string | null;
}

export interface SessionHeure {
  id: string;
  projet_id: string;
  date: string;
  duree: number;
  etiquette: Etiquette;
  facturable: boolean;
  created_at: string;
}

export interface SessionHeureAvecProjet extends SessionHeure {
  projets: { nom: string; type?: string; couleur?: string | null; icone?: string | null } | null;
}

export type TransactionStatut = "paye" | "signe" | "en_attente" | "previsionnel";

export interface TransactionCA {
  id: string;
  projet_id: string;
  devis_id: string | null;
  libelle: string;
  montant: number;
  date: string;
  date_paiement: string | null;
  statut: TransactionStatut;
  source: string;
  qonto_id: string | null;
  note: string;
  created_at: string;
}

export interface Parametre {
  cle: string;
  valeur: string;
  updated_at: string;
}

export interface Abonnement {
  id: string;
  nom: string;
  montant: number;
  periodicite: "mensuel" | "annuel";
  categorie: string | null;
  actif: boolean;
  date_debut: string | null;
  created_at: string;
}

export interface Provision {
  id: string;
  libelle: string;
  montant: number;
  date_prevue: string | null;
  type: "prelevement" | "depense" | "autre";
  created_at: string;
}

export interface Objectif {
  id: string;
  annee: number;
  mois: number;
  ca_cible: number;
  tjm_cible: number;
  jours_cibles: number;
}

export type TacheStatut = "backlog" | "a_faire" | "en_cours" | "review" | "termine";
export type RecurrenceType = "aucune" | "quotidien" | "hebdomadaire" | "mensuel" | "personnalise";
export type JourSemaine = "lun" | "mar" | "mer" | "jeu" | "ven" | "sam" | "dim";

export interface Tache {
  id: string;
  projet_id: string | null;
  titre: string;
  description: string | null;
  etiquette: string | null;
  statut: TacheStatut;
  temps_estime: number | null;
  ordre: number;
  do_date: string | null;
  recurrence: RecurrenceType;
  jours_recurrence: JourSemaine[] | null;
  derniere_occurrence: string | null;
  created_at: string;
  updated_at: string;
}

export interface TacheAvecProjet extends Tache {
  projets: { nom: string; type?: string } | null;
}

export interface SousTache {
  id: string;
  tache_id: string;
  titre: string;
  terminee: boolean;
  ordre: number;
  created_at: string;
}

export type PublicationStatut = "brouillon" | "planifie" | "publie" | "archive";

export interface PublicationLinkedIn {
  id: string;
  titre: string;
  contenu: string;
  lien_figma: string | null;
  theme: string;
  statut: PublicationStatut;
  date_planifiee: string | null;
  date_publication: string | null;
  lien_linkedin: string | null;
  projet_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicationLinkedInAvecProjet extends PublicationLinkedIn {
  projets: { nom: string } | null;
}
