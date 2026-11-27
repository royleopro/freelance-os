import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Grille de cartes KPI : 4 colonnes, puis 2×2, puis 1 colonne. */
export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {children}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  /** Valeur principale. Peut contenir un <Amount /> (masquable). */
  value: ReactNode;
  /** Pied de carte (ex. objectif, comparaison). */
  footer?: ReactNode;
  /** Bouton d'action en haut à droite (ex. œil : voir le détail). */
  action?: ReactNode;
  className?: string;
}

export function KpiCard({ label, value, footer, action, className }: KpiCardProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card/60 p-5 backdrop-blur-xl",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        {action}
      </div>
      <p className="font-mono text-3xl font-medium tracking-tight tabular-nums">{value}</p>
      {footer && (
        <div className="mt-auto border-t border-border pt-3 text-sm text-muted-foreground">{footer}</div>
      )}
    </section>
  );
}
