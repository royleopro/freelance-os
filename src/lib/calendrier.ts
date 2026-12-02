// Logique du calendrier (lot 10, phase A). Fonctions pures : aucune dépendance au navigateur ni à Supabase.
// Dates au format ISO « AAAA-MM-JJ », calculées en UTC pour éviter les décalages de fuseau.

export type Creneau = "jour" | "matin" | "apres_midi";
export type Lieu = "presentiel" | "distance";
export type TypeConge = "conges" | "indisponible";

export interface JourCalendrier {
  id: string;
  projet_id: string;
  date: string;
  creneau: Creneau;
  lieu: Lieu;
  bloque_agenda: boolean;
  note: string;
  /** Identifiant de l'événement Google « Occupé » créé par la synchronisation, s'il existe. */
  google_event_id?: string | null;
}

export interface Conge {
  id: string;
  type: TypeConge;
  date_debut: string;
  date_fin: string;
  libelle: string;
}

/** Horaires des demi-journées dans les événements Google (phase B). Validés par Léo. */
export const CRENEAU_HORAIRES: Record<"matin" | "apres_midi", [string, string]> = {
  matin: ["09:00", "13:00"],
  apres_midi: ["14:00", "18:00"],
};

const JOUR_MS = 86_400_000;

function versDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function versIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function ajouterJours(iso: string, n: number): string {
  return versIso(new Date(versDate(iso).getTime() + n * JOUR_MS));
}

/** 0 = dimanche … 6 = samedi */
export function jourSemaine(iso: string): number {
  return versDate(iso).getUTCDay();
}

export function estWeekend(iso: string): boolean {
  const j = jourSemaine(iso);
  return j === 0 || j === 6;
}

/** Toutes les dates de debut à fin incluses. Vide si fin < debut. */
export function plageDates(debut: string, fin: string): string[] {
  const dates: string[] = [];
  if (fin < debut) return dates;
  for (let d = debut; d <= fin; d = ajouterJours(d, 1)) dates.push(d);
  return dates;
}

/** Valeur d'une entrée en jours : journée = 1, demi-journée = 0,5. */
export function valeurCreneau(creneau: Creneau): number {
  return creneau === "jour" ? 1 : 0.5;
}

/**
 * Renvoie l'entrée qui empêche de poser `creneau` à `date`, ou null.
 * Un jour entier exclut tout autre créneau ; matin et après-midi peuvent coexister.
 * `exclureId` ignore l'entrée en cours de modification.
 */
export function conflitCreneau(
  entrees: JourCalendrier[],
  date: string,
  creneau: Creneau,
  exclureId?: string
): JourCalendrier | null {
  const duJour = entrees.filter((e) => e.date === date && e.id !== exclureId);
  if (creneau === "jour") return duJour[0] ?? null;
  return duJour.find((e) => e.creneau === "jour" || e.creneau === creneau) ?? null;
}

/** Vrai si la date est couverte par un congé ou une indisponibilité. */
export function estEnConge(conges: Conge[], date: string): boolean {
  return conges.some((c) => c.date_debut <= date && date <= c.date_fin);
}

/**
 * Pour une plage « du … au … » : dates à ajouter (hors week-ends, hors créneaux déjà pris)
 * et nombre de dates ignorées pour cause de conflit.
 */
export function planifierPlage(
  entrees: JourCalendrier[],
  debut: string,
  fin: string,
  creneau: Creneau
): { ajoutees: string[]; ignorees: number } {
  const ajoutees: string[] = [];
  let ignorees = 0;
  for (const date of plageDates(debut, fin)) {
    if (estWeekend(date)) continue;
    if (conflitCreneau(entrees, date, creneau)) ignorees++;
    else ajoutees.push(date);
  }
  return { ajoutees, ignorees };
}

export interface StatsPeriode {
  /** Somme des valeurs des entrées de la période, week-ends compris. */
  consacres: number;
  /** Part des consacrés dont la date est postérieure à aujourd'hui. */
  consacresAVenir: number;
  /** Jours ouvrés (lun–ven) couverts par un congé sur la période. */
  congesJours: number;
  /** Jours ouvrés libres à partir d'aujourd'hui, moins les entrées. Week-ends exclus. */
  libres: number;
}

export function statsPeriode(
  entrees: JourCalendrier[],
  conges: Conge[],
  debut: string,
  fin: string,
  aujourdhui: string
): StatsPeriode {
  const dansPeriode = entrees.filter((e) => e.date >= debut && e.date <= fin);
  const consacres = dansPeriode.reduce((s, e) => s + valeurCreneau(e.creneau), 0);
  const consacresAVenir = dansPeriode
    .filter((e) => e.date > aujourdhui)
    .reduce((s, e) => s + valeurCreneau(e.creneau), 0);

  const dates = plageDates(debut, fin);
  const ouvres = dates.filter((d) => !estWeekend(d));
  const congesJours = ouvres.filter((d) => estEnConge(conges, d)).length;

  const libresDates = ouvres.filter((d) => d >= aujourdhui && !estEnConge(conges, d));
  const prisLibres = dansPeriode
    .filter((e) => libresDates.includes(e.date))
    .reduce((s, e) => s + valeurCreneau(e.creneau), 0);
  const libres = Math.max(0, libresDates.length - prisLibres);

  return { consacres, consacresAVenir, congesJours, libres };
}

/** Format français : 17,5 j — jamais de point décimal. */
export function formatJours(n: number): string {
  return `${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} j`;
}

/** Lundi de la semaine contenant la date. */
export function lundiDe(iso: string): string {
  const decalage = (jourSemaine(iso) + 6) % 7;
  return ajouterJours(iso, -decalage);
}

/** Premier et dernier jour du mois contenant la date. */
export function bornesMois(iso: string): { debut: string; fin: string } {
  const [y, m] = iso.split("-").map(Number);
  const debut = `${y}-${String(m).padStart(2, "0")}-01`;
  const dernier = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { debut, fin: `${y}-${String(m).padStart(2, "0")}-${String(dernier).padStart(2, "0")}` };
}

/** Grille du mois : semaines complètes lun→dim (4 à 6 semaines), sous forme de lignes de 7 dates. */
export function grilleMois(iso: string): string[][] {
  const { debut, fin } = bornesMois(iso);
  const premier = lundiDe(debut);
  const dernier = ajouterJours(lundiDe(fin), 6);
  const dates = plageDates(premier, dernier);
  const semaines: string[][] = [];
  for (let i = 0; i < dates.length; i += 7) semaines.push(dates.slice(i, i + 7));
  return semaines;
}

/**
 * Vue trimestre : trois mois consécutifs à partir du mois de la date (glissante, mois par mois).
 * Libellé « octobre – décembre 2026 », ou « novembre 2026 – janvier 2027 » si l'année change.
 */
export function bornesTrimestre(iso: string): { debut: string; fin: string; mois: string[]; libelle: string } {
  const [y, m] = iso.split("-").map(Number);
  const mois = [0, 1, 2].map((k) => {
    const d = new Date(Date.UTC(y, m - 1 + k, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
  });
  const nomMois = (iso1: string, annee: boolean) =>
    new Date(iso1 + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", ...(annee ? { year: "numeric" } : {}), timeZone: "UTC" });
  const premier = mois[0];
  const dernier = mois[2];
  const memeAnnee = premier.slice(0, 4) === dernier.slice(0, 4);
  return {
    debut: premier,
    fin: bornesMois(dernier).fin,
    mois,
    libelle: `${nomMois(premier, !memeAnnee)} – ${nomMois(dernier, true)}`,
  };
}

/** Règle §5 : le présentiel bloque toujours dans Google Agenda ; la distance seulement si l'interrupteur est activé. */
export function doitBloquer(j: { lieu: Lieu; bloque_agenda: boolean }): boolean {
  return j.lieu === "presentiel" || j.bloque_agenda;
}

/** Corps d'un événement Google « Occupé » pour une entrée. La note privée n'est jamais envoyée. */
export function corpsEvenement(j: { date: string; creneau: Creneau; lieu: Lieu }, nomProjet: string) {
  const base = {
    summary: `Occupé · ${nomProjet}`,
    description: `Freelance OS · ${libelleLieu(j.lieu)}`,
    transparency: "opaque" as const,
  };
  if (j.creneau === "jour") {
    return { ...base, start: { date: j.date }, end: { date: ajouterJours(j.date, 1) } };
  }
  const [debut, fin] = CRENEAU_HORAIRES[j.creneau];
  return {
    ...base,
    start: { dateTime: `${j.date}T${debut}:00`, timeZone: "Europe/Paris" },
    end: { dateTime: `${j.date}T${fin}:00`, timeZone: "Europe/Paris" },
  };
}

function libelleLieu(lieu: Lieu): string {
  return lieu === "presentiel" ? "Présentiel" : "À distance";
}

/** Événement Google d'une période de congés : journée(s) entière(s), sans libellé privé. */
export function corpsEvenementConge(c: { type: TypeConge; date_debut: string; date_fin: string }) {
  return {
    summary: c.type === "conges" ? "Congés" : "Indisponible",
    description: "Freelance OS",
    transparency: "opaque" as const,
    start: { date: c.date_debut },
    end: { date: ajouterJours(c.date_fin, 1) },
  };
}

// ── Jours à placer (§2 bis) : engagements de jours sans date, répartis par mois ──

export interface EngagementMois {
  engagement_id: string;
  projet_id: string;
  /** Premier jour du mois, « AAAA-MM-01 ». */
  mois: string;
  jours: number;
}

/** Premier jour du mois contenant la date. */
export function premierDuMois(iso: string): string {
  return bornesMois(iso).debut;
}

/** Vrai si le mois est entièrement passé (son dernier jour est avant aujourd'hui). */
export function moisPasse(mois: string, aujourdhui: string): boolean {
  return bornesMois(mois).fin < aujourdhui;
}

/** Jours posés pour un projet dans un mois (valeurs 1 / 0,5). */
export function posesProjetMois(entrees: JourCalendrier[], projetId: string, mois: string): number {
  const { debut, fin } = bornesMois(mois);
  return entrees
    .filter((e) => e.projet_id === projetId && e.date >= debut && e.date <= fin)
    .reduce((s, e) => s + valeurCreneau(e.creneau), 0);
}

/** reste(M) = max(0, prévus − posés). */
export function resteMois(prevus: number, poses: number): number {
  return Math.max(0, prevus - poses);
}

export interface ResteEngagement {
  engagement_id: string;
  projet_id: string;
  prevus: number;
  poses: number;
  reste: number;
}

/**
 * Reste à placer, par engagement, pour un mois. Les mois entièrement passés sont ignorés (pas de reste).
 * `projetId` restreint le calcul à un projet (filtre du bandeau).
 */
export function restesDuMois(
  lignes: EngagementMois[],
  entrees: JourCalendrier[],
  mois: string,
  aujourdhui: string,
  projetId?: string
): ResteEngagement[] {
  if (moisPasse(mois, aujourdhui)) return [];
  return lignes
    .filter((l) => l.mois === mois && (!projetId || l.projet_id === projetId))
    .map((l) => {
      const poses = posesProjetMois(entrees, l.projet_id, mois);
      return { engagement_id: l.engagement_id, projet_id: l.projet_id, prevus: l.jours, poses, reste: resteMois(l.jours, poses) };
    });
}

/** Total des restes sur une liste de mois (mois passés exclus). */
export function resteSurMois(
  lignes: EngagementMois[],
  entrees: JourCalendrier[],
  mois: string[],
  aujourdhui: string
): number {
  return mois.reduce(
    (s, m) => s + restesDuMois(lignes, entrees, m, aujourdhui).reduce((t, r) => t + r.reste, 0),
    0
  );
}

/** Jours libres après déduction des jours à placer : peut être négatif (plus de jours à placer que de libres). */
export function soldeLibres(libres: number, resteAPlacer: number): number {
  return libres - resteAPlacer;
}

/**
 * Répartit un total sur n mois, au pas de 0,5. Le reste va aux premiers mois.
 * Ex. 40 j sur 6 mois → [7, 7, 6.5, 6.5, 6.5, 6.5].
 */
export function repartitionEquitable(total: number, n: number): number[] {
  if (n <= 0) return [];
  const unites = Math.round(total * 2);
  const base = Math.floor(unites / n);
  const reste = unites - base * n;
  return Array.from({ length: n }, (_, i) => (base + (i < reste ? 1 : 0)) / 2);
}

/** Vrai si deux plages de mois se recouvrent (mois de début et de fin inclus). */
export function plagesSeChevauchent(a: { debut: string; fin: string }, b: { debut: string; fin: string }): boolean {
  return a.debut <= b.fin && b.debut <= a.fin;
}

/** Valide une répartition : pas de 0,5, valeurs positives, au moins 1 jour au total. */
export function repartitionValide(valeurs: number[]): string | null {
  if (valeurs.some((v) => v < 0 || Math.round(v * 2) !== v * 2)) return "Les jours se saisissent par pas de 0,5, sans valeur négative.";
  if (valeurs.reduce((s, v) => s + v, 0) <= 0) return "Il faut au moins 1 jour à placer.";
  return null;
}

/**
 * Premier jour ouvré entièrement libre (ni réservation, ni congé) à partir d'aujourd'hui, dans le mois.
 * Renvoie null s'il n'en reste pas.
 */
export function premierJourLibreDuMois(
  mois: string,
  aujourdhui: string,
  entrees: JourCalendrier[],
  conges: Conge[]
): string | null {
  const { debut, fin } = bornesMois(mois);
  const depart = aujourdhui > debut ? aujourdhui : debut;
  for (const d of plageDates(depart, fin)) {
    if (estWeekend(d)) continue;
    if (entrees.some((e) => e.date === d)) continue;
    if (estEnConge(conges, d)) continue;
    return d;
  }
  return null;
}
