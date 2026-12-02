/** Périodes de la page Heures : dates ISO « yyyy-mm-dd », préréglages de la maquette. */

export interface PeriodeHeures {
  key: string;
  s: string;
  e: string;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

export function isoJour(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function ajouterJours(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function presetsHeures(now: Date): { key: string; label: string; periode: PeriodeHeures }[] {
  const y = now.getFullYear();
  const m = now.getMonth();
  const lundi = ajouterJours(now, -((now.getDay() + 6) % 7));
  const debutMois = (a: number, mo: number) => isoJour(new Date(a, mo, 1));
  const finMois = (a: number, mo: number) => isoJour(new Date(a, mo + 1, 0));
  const mp = m === 0 ? 11 : m - 1;
  const ap = m === 0 ? y - 1 : y;
  return [
    { key: "semaine", label: "Semaine en cours", periode: { key: "semaine", s: isoJour(lundi), e: isoJour(ajouterJours(lundi, 6)) } },
    { key: "mois", label: "Mois en cours", periode: { key: "mois", s: debutMois(y, m), e: finMois(y, m) } },
    { key: "prec", label: "Mois précédent", periode: { key: "prec", s: debutMois(ap, mp), e: finMois(ap, mp) } },
    { key: "30j", label: "30 derniers jours", periode: { key: "30j", s: isoJour(ajouterJours(now, -29)), e: isoJour(now) } },
    { key: "90j", label: "90 derniers jours", periode: { key: "90j", s: isoJour(ajouterJours(now, -89)), e: isoJour(now) } },
    { key: "annee", label: "Année en cours", periode: { key: "annee", s: `${y}-01-01`, e: `${y}-12-31` } },
  ];
}

/** Libellé du bouton : mois et année pour les mois entiers, sinon la plage de dates. */
export function libellePeriodeHeures(p: PeriodeHeures): string {
  const [ya, ma] = p.s.split("-").map(Number);
  if (p.key === "mois" || p.key === "prec") {
    return new Date(ya, ma - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase());
  }
  if (p.key === "annee") return `Année ${ya}`;
  const fmt = (iso: string, avecAnnee: boolean) =>
    new Date(iso + "T00:00:00").toLocaleDateString("fr-FR", avecAnnee ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" });
  return `${fmt(p.s, false)} – ${fmt(p.e, true)}`;
}

/** Vrai si la date ISO (yyyy-mm-dd) est dans la période, bornes incluses. */
export function dansPeriode(dateIso: string, p: PeriodeHeures): boolean {
  const d = dateIso.slice(0, 10);
  return d >= p.s && d <= p.e;
}
