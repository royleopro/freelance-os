"use client";

import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCompactLayout } from "@/hooks/use-compact-layout";
import { cn } from "@/lib/utils";

interface SidePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Pied du panneau (boutons). Pleine largeur sur mobile. */
  footer?: ReactNode;
  className?: string;
}

/**
 * Panneau de création / modification (et filtres, actions sur mobile).
 * Bureau : panneau latéral à droite. Mobile (≤ 860 px) : feuille du bas, poignée en haut.
 */
export function SidePanel({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: SidePanelProps) {
  const compact = useCompactLayout();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={compact ? "bottom" : "right"}
        className={cn(
          "gap-0 bg-card p-0 text-card-foreground",
          compact
            ? "max-h-[92dvh] rounded-t-xl border-t pb-[env(safe-area-inset-bottom,0px)]"
            : "w-full sm:max-w-md",
          className
        )}
      >
        {compact && (
          <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/40" />
        )}

        <SheetHeader className="shrink-0 gap-1 px-6 pt-6 pb-4 pr-14 max-desk:px-4 max-desk:pt-3">
          <SheetTitle className="font-heading text-xl font-medium">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6 max-desk:px-4">
          {children}
        </div>

        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-6 py-4 max-desk:px-4 max-desk:[&>*]:flex-1">
            {footer}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
