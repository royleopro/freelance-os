"use client";

import { Button } from "@/components/ui/button";
import { decomposeMinutes, formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Raccourcis de durée de la maquette : 0h30 · 1h · 2h · 4h · 7h. */
const DEFAULT_SHORTCUTS = [30, 60, 120, 240, 420];

interface DurationInputProps {
  id?: string;
  /** Durée totale en minutes (null = aucune saisie). */
  value: number | null;
  onChange: (minutes: number) => void;
  shortcuts?: number[];
  disabled?: boolean;
  className?: string;
}

/**
 * Saisie d'une durée en deux champs (heures + minutes) avec raccourcis.
 * La valeur sortante est toujours un nombre de minutes totales.
 */
export function DurationInput({
  id,
  value,
  onChange,
  shortcuts = DEFAULT_SHORTCUTS,
  disabled,
  className,
}: DurationInputProps) {
  const { heures, minutes } = decomposeMinutes(value ?? 0);

  function setHeures(raw: string) {
    const h = clamp(Math.floor(Number(raw) || 0), 0, 999);
    onChange(h * 60 + minutes);
  }

  function setMinutes(raw: string) {
    const m = clamp(Math.floor(Number(raw) || 0), 0, 59);
    onChange(heures * 60 + m);
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={id ? `${id}-heures` : undefined} className="flex flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Heures</span>
          <input
            id={id ? `${id}-heures` : undefined}
            type="number"
            inputMode="numeric"
            min={0}
            max={999}
            step={1}
            value={heures}
            disabled={disabled}
            onChange={(e) => setHeures(e.target.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm tabular-nums text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50"
          />
        </label>
        <label htmlFor={id ? `${id}-minutes` : undefined} className="flex flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Minutes</span>
          <input
            id={id ? `${id}-minutes` : undefined}
            type="number"
            inputMode="numeric"
            min={0}
            max={59}
            step={1}
            value={minutes}
            disabled={disabled}
            onChange={(e) => setMinutes(e.target.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm tabular-nums text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Raccourcis de durée">
        {shortcuts.map((minutesShortcut) => {
          const selected = value === minutesShortcut;
          return (
            <Button
              key={minutesShortcut}
              type="button"
              variant={selected ? "default" : "secondary"}
              size="default"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(minutesShortcut)}
              className="min-w-16 tabular-nums"
            >
              {formatMinutes(minutesShortcut)}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
