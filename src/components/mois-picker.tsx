"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const MOIS_NOMS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

interface MoisPickerProps {
  id?: string;
  /** Premier jour du mois, « AAAA-MM-01 ». Vide = aucun mois choisi. */
  value: string;
  /** Renvoie toujours le premier jour du mois, « AAAA-MM-01 ». */
  onChange: (value: string) => void;
  /** Années proposées (par défaut : 3 ans avant et 5 ans après l'année courante). */
  anneeMin?: number;
  anneeMax?: number;
  invalid?: boolean;
  className?: string;
}

/** Sélecteur de mois : un mois et une année, jamais un jour précis. */
export function MoisPicker({ id, value, onChange, anneeMin, anneeMax, invalid, className }: MoisPickerProps) {
  const anneeCourante = new Date().getFullYear();
  const debut = anneeMin ?? anneeCourante - 3;
  const fin = anneeMax ?? anneeCourante + 5;
  const annees = Array.from({ length: fin - debut + 1 }, (_, i) => String(debut + i));

  const [annee, mois] = value ? value.split("-") : ["", ""];

  function changer(nouvelleAnnee: string, nouveauMois: string) {
    if (!nouvelleAnnee || !nouveauMois) return;
    onChange(`${nouvelleAnnee}-${nouveauMois.padStart(2, "0")}-01`);
  }

  return (
    <div id={id} className={cn("flex items-center gap-2", className)}>
      <Select value={mois ? String(Number(mois)) : ""} onValueChange={(v) => changer(annee || annees[3] || String(anneeCourante), v ?? "")}>
        <SelectTrigger className={cn("min-w-0 flex-1", invalid && "border-destructive")} aria-label="Mois">
          <SelectValue placeholder="Mois" />
        </SelectTrigger>
        <SelectContent>
          {MOIS_NOMS.map((nom, i) => (
            <SelectItem key={nom} value={String(i + 1)}>{nom}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={annee} onValueChange={(v) => changer(v ?? "", mois || "1")}>
        <SelectTrigger className={cn("w-28", invalid && "border-destructive")} aria-label="Année">
          <SelectValue placeholder="Année" />
        </SelectTrigger>
        <SelectContent>
          {annees.map((a) => (
            <SelectItem key={a} value={a}>{a}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
