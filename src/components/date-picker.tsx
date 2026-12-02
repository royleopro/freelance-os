"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Sélecteur de date personnalisé (jamais le picker natif).
 * Valeur et sortie au format ISO « yyyy-mm-dd » (chaîne vide = aucune date).
 * Calendrier en français, lundi en premier, bornes min / max.
 */

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}

const WEEKDAYS = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"];
const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const monthFormat = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

function parseIso(value: string): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  placeholder = "Choisir une date",
  disabled,
  invalid,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseIso(value);
  const minDate = parseIso(min ?? "");
  const maxDate = parseIso(max ?? "");
  const today = new Date();
  const [view, setView] = useState<Date>(() => startOfMonth(selected ?? today));

  function handleOpenChange(next: boolean) {
    if (next) setView(startOfMonth(selected ?? new Date()));
    setOpen(next);
  }

  function isOutOfRange(date: Date) {
    return (minDate !== null && date < minDate) || (maxDate !== null && date > maxDate);
  }

  function choose(date: Date) {
    if (isOutOfRange(date)) return;
    onChange(toIso(date));
    setOpen(false);
  }

  // Grille : 6 semaines max, lundi en première colonne
  const firstWeekday = (view.getDay() + 6) % 7;
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(view.getFullYear(), view.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = monthFormat.format(view);

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        id={id}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive",
          className
        )}
      >
        <span className={cn("truncate", !selected && "text-muted-foreground")}>
          {selected ? dateFormat.format(selected) : placeholder}
        </span>
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" className="z-50">
          <Popover.Popup className="w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg outline-none">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Mois précédent"
                onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
              >
                <ChevronLeft />
              </Button>
              <p className="font-heading text-sm font-semibold capitalize">{monthLabel}</p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Mois suivant"
                onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
              >
                <ChevronRight />
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1 text-xs text-muted-foreground">
                  {day}
                </span>
              ))}
              {cells.map((date, index) => {
                if (!date) return <span key={`empty-${index}`} />;
                const isSelected = selected !== null && isSameDay(date, selected);
                const isToday = isSameDay(date, today);
                const disabledDay = isOutOfRange(date);
                return (
                  <button
                    key={toIso(date)}
                    type="button"
                    disabled={disabledDay}
                    aria-label={dateFormat.format(date)}
                    aria-pressed={isSelected}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => choose(date)}
                    className={cn(
                      "flex h-10 w-full items-center justify-center rounded-lg text-sm tabular-nums transition-colors outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-30",
                      isToday && !isSelected && "text-primary ring-1 ring-primary ring-inset",
                      isSelected && "bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
                    )}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => choose(new Date(today.getFullYear(), today.getMonth(), today.getDate()))}
              >
                Aujourd&apos;hui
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
