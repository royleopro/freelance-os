/** Périodes de la page Statistiques : une plage de mois (comme la maquette), indices = année × 12 + mois (0-11). */

export const MOIS_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];
export const MOIS_LABELS_SHORT = [
  "Jan", "Fév", "Mar", "Avr", "Mai", "Juin",
  "Juil", "Août", "Sep", "Oct", "Nov", "Déc",
];

export interface Plage {
  s: number;
  e: number;
}

export interface Preset {
  key: string;
  label: string;
  plage: Plage;
}

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const indexMois = (annee: number, mois0: number) => annee * 12 + mois0;
export const anneeDe = (i: number) => Math.floor(i / 12);
export const moisDe = (i: number) => i % 12;

export function plageMois(p: Plage): number[] {
  return Array.from({ length: p.e - p.s + 1 }, (_, k) => p.s + k);
}

export function plageIso(p: Plage): { start: string; end: string } {
  const fin = new Date(anneeDe(p.e), moisDe(p.e) + 1, 0).getDate();
  return {
    start: `${anneeDe(p.s)}-${pad2(moisDe(p.s) + 1)}-01`,
    end: `${anneeDe(p.e)}-${pad2(moisDe(p.e) + 1)}-${pad2(fin)}`,
  };
}

/** Libellé comme la maquette : « Novembre 2026 », « Année 2026 », « Jan – Juin 2026 », « Nov 2025 – Fév 2026 ». */
export function plageLabel(p: Plage): string {
  const a = anneeDe(p.s);
  const b = anneeDe(p.e);
  const ma = moisDe(p.s);
  const mb = moisDe(p.e);
  if (p.s === p.e) return `${MOIS_LABELS[ma]} ${a}`;
  if (a === b && ma === 0 && mb === 11) return `Année ${a}`;
  return a === b
    ? `${MOIS_LABELS_SHORT[ma]} – ${MOIS_LABELS_SHORT[mb]} ${b}`
    : `${MOIS_LABELS_SHORT[ma]} ${a} – ${MOIS_LABELS_SHORT[mb]} ${b}`;
}

/** Période de même durée juste avant (pour les variations). */
export function plagePrecedente(p: Plage): Plage {
  const n = p.e - p.s + 1;
  return { s: p.s - n, e: p.s - 1 };
}

export function plageEgale(a: Plage, b: Plage): boolean {
  return a.s === b.s && a.e === b.e;
}

export function plageSlug(p: Plage): string {
  return `${anneeDe(p.s)}-${pad2(moisDe(p.s) + 1)}_${anneeDe(p.e)}-${pad2(moisDe(p.e) + 1)}`;
}

/** Raccourcis de la période : N-1, N, N+1, 12 / 6 / 3 derniers mois, depuis le début. */
export function presetsPlages(now: Date, minAnnee: number): Preset[] {
  const y = now.getFullYear();
  const nowI = indexMois(y, now.getMonth());
  const annee = (a: number) => ({ s: indexMois(a, 0), e: indexMois(a, 11) });
  return [
    { key: "n1", label: `Année ${y - 1}`, plage: annee(y - 1) },
    { key: "n", label: `Année ${y}`, plage: annee(y) },
    { key: "n+1", label: `Année ${y + 1}`, plage: annee(y + 1) },
    { key: "12m", label: "12 derniers mois", plage: { s: nowI - 11, e: nowI } },
    { key: "6m", label: "6 derniers mois", plage: { s: nowI - 5, e: nowI } },
    { key: "3m", label: "3 derniers mois", plage: { s: nowI - 2, e: nowI } },
    { key: "tout", label: "Depuis le début", plage: { s: indexMois(minAnnee, 0), e: nowI } },
  ];
}
