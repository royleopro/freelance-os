"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Sélecteur de mois, même style que DatePicker, mais la grille affiche les 12 mois d'une année.
 * Valeur et sortie au format « AAAA-MM-01 » (premier jour du mois). Chaîne vide = aucun mois.
 */

interface MoisPickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Bornes au format « AAAA-MM-01 » : les mois hors bornes sont désactivés. */
  min?: string;
  max?: string;
  placeholder?: string;
  invalid?: boolean;
  className?: string;
}

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const libelleFormat = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Année et mois (0-11) d'une valeur « AAAA-MM-01 », ou null. */
function parseMois(value: string): { annee: number; mois: number } | null {
  if (!value) return null;
  const [y, m] = value.split("-").map(Number);
  if (!y || !m) return null;
  return { annee: y, mois: m - 1 };
}

function versIso(annee: number, mois: number): string {
  return `${annee}-${String(mois + 1).padStart(2, "0")}-01`;
}

/** Compare deux mois : négatif si a < b. */
function comparer(a: { annee: number; mois: number }, b: { annee: number; mois: number }): number {
  return a.annee !== b.annee ? a.annee - b.annee : a.mois - b.mois;
}

export function MoisPicker({ id, value, onChange, min, max, placeholder = "Choisir un mois", invalid, className }: MoisPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseMois(value);
  const minMois = parseMois(min ?? "");
  const maxMois = parseMois(max ?? "");
  const aujourdhui = new Date();
  const courant = { annee: aujourdhui.getFullYear(), mois: aujourdhui.getMonth() };
  const [annee, setAnnee] = useState<number>(selected?.annee ?? aujourdhui.getFullYear());

  function horsBornes(m: { annee: number; mois: number }) {
    return (minMois !== null && comparer(m, minMois) < 0) || (maxMois !== null && comparer(m, maxMois) > 0);
  }

  function choisir(mois: number) {
    onChange(versIso(annee, mois));
    setOpen(false);
  }

  function handleOpenChange(next: boolean) {
    if (next) setAnnee(selected?.annee ?? aujourdhui.getFullYear());
    setOpen(next);
  }

  const libelle = selected ? libelleFormat.format(new Date(Date.UTC(selected.annee, selected.mois, 1))) : "";

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive",
          className
        )}
      >
        <span className={cn("truncate capitalize", !selected && "text-muted-foreground")}>{selected ? libelle : placeholder}</span>
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" className="z-50">
          <Popover.Popup className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg outline-none">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Button type="button" variant="ghost" size="icon" aria-label="Année précédente" onClick={() => setAnnee((a) => a - 1)}>
                <ChevronLeft />
              </Button>
              <p className="font-heading text-sm font-semibold tabular-nums">{annee}</p>
              <Button type="button" variant="ghost" size="icon" aria-label="Année suivante" onClick={() => setAnnee((a) => a + 1)}>
                <ChevronRight />
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {MOIS_COURTS.map((nom, mois) => {
                const m = { annee, mois };
                const estChoisi = selected !== null && comparer(selected, m) === 0;
                const estCourant = comparer(courant, m) === 0;
                const desactive = horsBornes(m);
                return (
                  <button
                    key={nom}
                    type="button"
                    disabled={desactive}
                    aria-pressed={estChoisi}
                    aria-label={libelleFormat.format(new Date(Date.UTC(annee, mois, 1)))}
                    onClick={() => choisir(mois)}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-lg text-sm capitalize transition-colors outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-30",
                      estCourant && !estChoisi && "text-primary ring-1 ring-primary ring-inset",
                      estChoisi && "bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
                    )}
                  >
                    {nom}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={horsBornes(courant)}
                onClick={() => {
                  onChange(versIso(courant.annee, courant.mois));
                  setOpen(false);
                }}
              >
                Ce mois-ci
              </Button>
              {value && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                >
                  Effacer
                </Button>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
