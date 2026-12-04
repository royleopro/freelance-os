/** Prochain jour lun→ven strictement après `date` (YYYY-MM-DD). Les fériés comptent comme travaillés. */
export function nextWorkday(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  do {
    d.setUTCDate(d.getUTCDate() + 1);
  } while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
}
