"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCompactLayout } from "@/hooks/use-compact-layout";
import { cn } from "@/lib/utils";

export interface PresetPeriode {
  key: string;
  label: string;
}

interface PeriodePickerProps {
  /** Libellé affiché sur le bouton, ex. « Novembre 2026 ». */
  label: string;
  presets: PresetPeriode[];
  /** Préréglage actif (coché) ; null si la plage est personnalisée. */
  activeKey: string | null;
  onPreset: (key: string) => void;
  /** Titre de la section personnalisée (absente si non fournie). */
  customTitle?: string;
  /** Formulaire de plage personnalisée ; reçoit `fermer` à appeler après application. */
  custom?: (fermer: () => void) => ReactNode;
}

/**
 * Sélecteur de période du header (maquette) : bouton « calendrier · libellé · chevron »,
 * panneau avec préréglages (✓ sur le choisi) et plage personnalisée.
 * Bureau : panneau flottant sous le bouton. Mobile : en place, dans la feuille Filtres.
 */
export function PeriodePicker({ label, presets, activeKey, onPreset, customTitle, custom }: PeriodePickerProps) {
  const compact = useCompactLayout();
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Fermeture au clic extérieur et à Échap
  useEffect(() => {
    if (!ouvert) return;
    const surClic = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOuvert(false);
    };
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("mousedown", surClic);
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("mousedown", surClic);
      document.removeEventListener("keydown", surTouche);
    };
  }, [ouvert]);

  return (
    <div ref={ref} className={cn("relative", compact && "w-full")}>
      <Button
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        aria-controls="periode-panneau"
        onClick={() => setOuvert((o) => !o)}
        className={cn("h-10 gap-2", compact && "w-full justify-between")}
      >
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
        <span className="truncate">{label}</span>
        {ouvert ? <ChevronUp className="size-4 text-muted-foreground" aria-hidden /> : <ChevronDown className="size-4 text-muted-foreground" aria-hidden />}
      </Button>

      {ouvert && (
        <div
          id="periode-panneau"
          role="dialog"
          aria-label="Choisir une période"
          className={cn(
            "z-40 flex flex-col rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg",
            compact ? "mt-3 w-full border-0 p-0 shadow-none" : "absolute top-full right-0 mt-2 w-[340px] max-w-[calc(100vw-2rem)]"
          )}
        >
          <div role="radiogroup" aria-label="Préréglages" className="flex flex-col">
            {presets.map((p) => {
              const actif = activeKey === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  role="radio"
                  aria-checked={actif}
                  onClick={() => {
                    onPreset(p.key);
                    setOuvert(false);
                  }}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-base transition-colors outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {p.label}
                  {actif && <Check className="size-4 text-primary" aria-hidden />}
                </button>
              );
            })}
          </div>

          {custom && (
            <div className="mt-2 flex flex-col gap-3 border-t border-border px-2 pt-3 pb-1">
              {customTitle && <p className="text-sm text-muted-foreground">{customTitle}</p>}
              {custom(() => setOuvert(false))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
