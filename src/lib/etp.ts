/** Base de comparaison : CDI à temps plein, 35 h par semaine = 7 h × 5 jours. */
export const HEURES_PAR_JOUR_CDI = 7;
/** Congés payés légaux retirés de la base de comparaison (fictifs : ils ne sont pas posés). */
export const CP_JOURS_PAR_AN = 25;

/** Nombre de jours ouvrés (lundi à vendredi) entre deux dates ISO « AAAA-MM-JJ », bornes incluses. */
export function joursOuvres(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  const fin = Date.UTC(ey, em - 1, ed);
  let n = 0;
  for (let t = Date.UTC(sy, sm - 1, sd); t <= fin; t += 86400000) {
    const jour = new Date(t).getUTCDay();
    if (jour !== 0 && jour !== 6) n++;
  }
  return n;
}

/**
 * Capacité de la base CDI sur la période, en heures.
 * Jours ouvrés de la période × 7 h, moins la part des 25 CP annuels au prorata
 * (CP × jours ouvrés de la période ÷ jours ouvrés de l'année).
 */
export function capaciteCdi(startIso: string, endIso: string): number {
  const annee = Number(startIso.slice(0, 4));
  const ouvresPeriode = joursOuvres(startIso, endIso);
  const ouvresAnnee = joursOuvres(`${annee}-01-01`, `${annee}-12-31`);
  const cpPeriode = ouvresAnnee > 0 ? (CP_JOURS_PAR_AN * ouvresPeriode) / ouvresAnnee : 0;
  return (ouvresPeriode - cpPeriode) * HEURES_PAR_JOUR_CDI;
}

/** Équivalent temps plein en % : heures travaillées ÷ capacité CDI de la période. */
export function equivalentTempsPlein(heuresTravaillees: number, startIso: string, endIso: string): number | null {
  const capacite = capaciteCdi(startIso, endIso);
  return capacite > 0 ? (heuresTravaillees / capacite) * 100 : null;
}
