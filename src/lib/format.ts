/**
 * Utilitaires de formatage — un seul endroit pour les heures et les montants.
 *
 * Heures : toujours « 2h18 » (jamais « 2,3 h »). Heure ronde : « 2h ».
 * Montants : « 1 185€ » (sans espace avant €, comme les maquettes) ; décimales seulement si besoin.
 * Saisie : heures + minutes (voir components/duration-input.tsx).
 */

/** Décompose un nombre de minutes totales en { heures, minutes }. */
export function decomposeMinutes(totalMinutes: number): { heures: number; minutes: number } {
  const total = Math.max(0, Math.round(totalMinutes));
  return { heures: Math.floor(total / 60), minutes: total % 60 };
}

/** Formate un nombre de minutes totales : 138 → « 2h18 », 120 → « 2h », 0 → « 0h ». */
export function formatMinutes(totalMinutes: number): string {
  const { heures, minutes } = decomposeMinutes(totalMinutes);
  if (minutes === 0) return `${heures}h`;
  return `${heures}h${String(minutes).padStart(2, "0")}`;
}

/** Formate des heures décimales : 2.3 → « 2h18 ». */
export function formatHeures(heures: number): string {
  return formatMinutes(heures * 60);
}

/**
 * Formate un montant en euros, comme la maquette : « 1 185€ », « 4 561,34€ ».
 * `decimales` force deux décimales ; sinon, deux décimales seulement si le montant n'est pas entier.
 */
export function formatEuro(montant: number, options: { decimales?: boolean } = {}): string {
  const avecDecimales = options.decimales ?? !Number.isInteger(montant);
  const texte = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: avecDecimales ? 2 : 0,
    maximumFractionDigits: avecDecimales ? 2 : 0,
  }).format(montant);
  return `${texte}€`;
}
