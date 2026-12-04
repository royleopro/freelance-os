/**
 * Conversion durées : l'API travaille en minutes entières, la colonne
 * `sessions_heures.duree` (numeric(6,2)) stocke des heures décimales.
 */

/** Minutes entières → heures décimales arrondies à 2 décimales (format de la colonne). */
export function minutesToDecimalHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

/** Heures décimales (colonne) → minutes entières. */
export function decimalHoursToMinutes(hours: number): number {
  return Math.round(hours * 60);
}
