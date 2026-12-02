"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface MoisPickerProps {
  id?: string;
  /** Premier jour du mois, « AAAA-MM-01 ». Vide = aucun mois choisi. */
  value: string;
  /** Renvoie toujours le premier jour du mois, « AAAA-MM-01 ». */
  onChange: (value: string) => void;
  /** Première et dernière année proposées (par défaut : 3 ans avant et 5 ans après l'année courante). */
  anneeMin?: number;
  anneeMax?: number;
  invalid?: boolean;
  className?: string;
}

/** Une seule liste de mois, libellés « décembre 2026 ». */
export function MoisPicker({ id, value, onChange, anneeMin, anneeMax, invalid, className }: MoisPickerProps) {
  const anneeCourante = new Date().getFullYear();
  const debut = anneeMin ?? anneeCourante - 3;
  const fin = anneeMax ?? anneeCourante + 5;

  const options: { value: string; label: string }[] = [];
  for (let a = debut; a <= fin; a++) {
    for (let m = 1; m <= 12; m++) {
      const iso = `${a}-${String(m).padStart(2, "0")}-01`;
      const label = new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
      options.push({ value: iso, label: label.charAt(0).toUpperCase() + label.slice(1) });
    }
  }

  return (
    <Select value={value} items={options} onValueChange={(v) => { if (v) onChange(v); }}>
      <SelectTrigger id={id} className={cn("w-full", invalid && "border-destructive", className)} aria-label="Mois">
        <SelectValue placeholder="Choisir un mois" />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
