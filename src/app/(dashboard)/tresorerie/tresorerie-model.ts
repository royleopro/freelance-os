/** Calculs de la page Trésorerie (maquette « Projection de trésorerie »). Fonctions pures. */
import type { Abonnement, TransactionCA } from "@/lib/types";

export const HORIZON = 12; // mois affichés dans le graphique
export const HORIZON_VIABLE = 6; // mois pris en compte pour le salaire viable et « à signer »

export const MOIS_COURTS = ["Janv", "Févr", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];
export const MOIS_LONGS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Coût mensuel d'un abonnement actif (annuel ÷ 12). */
export function coutMensuel(a: Abonnement): number {
  if (!a.actif) return 0;
  return a.periodicite === "annuel" ? a.montant / 12 : a.montant;
}

export interface MoisProjection {
  /** Index 0 = mois en cours. */
  i: number;
  annee: number;
  mois: number; // 0-11
  court: string;
  long: string; // « novembre 2026 »
  cle: string; // « 2026-11 »
  /** CA signé + facturé (non encore payé) dont l'échéance tombe dans ce mois. */
  sig: number;
  /** CA prévisionnel dont l'échéance tombe dans ce mois. */
  pr: number;
  /** Détail par projet du mois. */
  projets: { projetId: string; sig: number; pr: number }[];
}

export interface LigneProjection {
  i: number;
  debut: number;
  sig: number;
  pr: number;
  fra: number;
  urs: number;
  sal: number;
  fin: number;
}

/** Les 12 mois glissants, mois en cours en premier, avec CA signé et prévisionnel par mois et par projet. */
export function construireMois(transactions: TransactionCA[], maintenant: Date): MoisProjection[] {
  const y0 = maintenant.getFullYear();
  const m0 = maintenant.getMonth();
  const mois: MoisProjection[] = Array.from({ length: HORIZON }, (_, i) => {
    const d = new Date(y0, m0 + i, 1);
    const annee = d.getFullYear();
    const m = d.getMonth();
    return {
      i,
      annee,
      mois: m,
      court: MOIS_COURTS[m],
      long: `${MOIS_LONGS[m]} ${annee}`,
      cle: `${annee}-${pad2(m + 1)}`,
      sig: 0,
      pr: 0,
      projets: [],
    };
  });
  const indexParCle = new Map(mois.map((m) => [m.cle, m.i]));
  const debutMois = `${y0}-${pad2(m0 + 1)}`;
  for (const t of transactions) {
    if (t.statut === "paye") continue; // déjà dans le solde du compte
    const cle = (t.date ?? "").slice(0, 7);
    // Échéance passée non payée : comptée dans le mois en cours
    const index = cle < debutMois ? 0 : indexParCle.get(cle);
    if (index === undefined) continue;
    const bucket = mois[index];
    const entree = bucket.projets.find((p) => p.projetId === (t.projet_id ?? ""));
    const estPrev = t.statut === "previsionnel";
    const montant = t.montant;
    if (estPrev) bucket.pr += montant;
    else bucket.sig += montant;
    if (entree) {
      if (estPrev) entree.pr += montant;
      else entree.sig += montant;
    } else {
      bucket.projets.push({ projetId: t.projet_id ?? "", sig: estPrev ? 0 : montant, pr: estPrev ? montant : 0 });
    }
  }
  return mois;
}

/** Projection mois après mois à partir du solde de départ. */
export function projeter(
  mois: MoisProjection[],
  depart: number,
  taux: number,
  frais: number,
  salaire: number,
  inclurePrev: boolean
): LigneProjection[] {
  let solde = depart;
  return mois.map((m) => {
    const pr = inclurePrev ? m.pr : 0;
    const ca = m.sig + pr;
    const urs = ca * taux;
    // Le mois en cours ne porte pas de salaire simulé : il est considéré comme déjà versé
    const sal = m.i === 0 ? 0 : salaire;
    const fin = solde + ca - frais - urs - sal;
    const ligne: LigneProjection = { i: m.i, debut: solde, sig: m.sig, pr, fra: frais, urs, sal, fin };
    solde = fin;
    return ligne;
  });
}

/**
 * Salaire max pour finir à 0 € sur les 6 premiers mois (arrondi à 10 €).
 * Le mois en cours n'a pas de salaire : la moyenne se fait sur les mois où il est versé.
 */
export function salaireViable(mois: MoisProjection[], depart: number, taux: number, frais: number, inclurePrev: boolean): number {
  let cum = depart;
  let meilleur = Infinity;
  for (let k = 0; k < HORIZON_VIABLE; k++) {
    const m = mois[k];
    cum += (m.sig + (inclurePrev ? m.pr : 0)) * (1 - taux) - frais;
    if (k >= 1) meilleur = Math.min(meilleur, cum / k);
  }
  return Math.max(0, Math.floor(meilleur / 10) * 10);
}

/** CA à signer d'ici 6 mois pour conserver le salaire simulé. */
export function caASigner(mois: MoisProjection[], depart: number, taux: number, frais: number, salaire: number, inclurePrev: boolean): number {
  const lignes = projeter(mois, depart, taux, frais, salaire, inclurePrev).slice(0, HORIZON_VIABLE);
  const minimum = Math.min(...lignes.map((l) => l.fin));
  return minimum < 0 ? Math.ceil(-minimum / (1 - taux) / 10) * 10 : 0;
}

/** Catégories de frais fixes (abonnements actifs) : montant mensuel et détail. */
export interface CategorieFrais {
  nom: string;
  mensuel: number;
  abos: { nom: string; annuel: boolean; cout: number; montant: number }[];
}

export function categoriesFrais(abos: Abonnement[]): CategorieFrais[] {
  const map = new Map<string, CategorieFrais>();
  for (const a of abos) {
    if (!a.actif) continue;
    const nom = a.categorie ?? "Divers";
    const cat = map.get(nom) ?? { nom, mensuel: 0, abos: [] };
    const cout = coutMensuel(a);
    cat.mensuel += cout;
    cat.abos.push({ nom: a.nom, annuel: a.periodicite === "annuel", cout, montant: a.montant });
    map.set(nom, cat);
  }
  return [...map.values()].sort((a, b) => b.mensuel - a.mensuel);
}
