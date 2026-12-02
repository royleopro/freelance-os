"use client";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** Les options se répartissent la largeur disponible (même largeur chacune). */
  fill?: boolean;
}

/** Bascule à choix unique (ex. 6 mois / année / depuis le début). L'option active est bien visible. */
export function Segmented<T extends string>({ label, options, value, onChange, className, fill }: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        fill ? "flex w-full" : "inline-flex max-w-full",
        "items-center gap-1 overflow-x-auto rounded-lg bg-secondary p-1",
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-8 shrink-0 whitespace-nowrap rounded-md px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              fill && "flex-1 px-2",
              active
                ? "bg-card font-medium text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
