/**
 * Utilitaires de formatage — un seul endroit pour les heures et les montants.
 *
 * Heures : toujours « 2h18 » (jamais « 2,3 h »). Heure ronde : « 2h ».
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

/** Formate un montant en euros, sans décimales par défaut : 1185 → « 1 185 € ». */
export function formatEuro(montant: number, options: { decimales?: boolean } = {}): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: options.decimales ? 2 : 0,
    maximumFractionDigits: options.decimales ? 2 : 0,
  }).format(montant);
}
