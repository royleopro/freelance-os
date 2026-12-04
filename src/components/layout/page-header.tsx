"use client";

import { useState, type ReactNode } from "react";
import { PanelLeft, PanelLeftClose, Plus, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyToggle } from "@/components/privacy-toggle";
import { SidePanel } from "@/components/side-panel";
import { useCompactLayout } from "@/hooks/use-compact-layout";
import { useAppShell } from "./app-shell";

export interface PageAction {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
}

export interface PageHeaderProps {
  title: string;
  /** Élément affiché avant le titre, ex. la pastille d'un projet. */
  leading?: ReactNode;
  /** Filtres globaux (année, période…). Dans le header sur bureau, dans la feuille « Filtres » sur mobile. */
  filters?: ReactNode;
  /** Valeur affichée sur le bouton Filtres mobile, ex. « Novembre 2026 ». */
  filtersSummary?: string;
  /**
   * Actions de la page. Bureau : ligne sous le titre.
   * Mobile : bouton + flottant (1 action = exécutée directement, plusieurs = feuille « Actions rapides »).
   */
  actions?: PageAction[];
}

/**
 * En-tête collant de chaque page.
 * - Bureau : bouton menu, titre, filtres, œil ; actions en dessous.
 * - Mobile (≤ 860 px) : une seule ligne (titre · Filtres · œil), pas de bouton menu, bouton + flottant.
 */
export function PageHeader({ title, leading, filters, filtersSummary, actions = [] }: PageHeaderProps) {
  const compact = useCompactLayout();
  const { sidebarOpen, toggleSidebar } = useAppShell();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  const hasFilters = Boolean(filters);
  const hasActions = actions.length > 0;

  return (
    <>
      <header className="sticky top-0 z-30 -mx-6 -mt-5 mb-6 border-b max-desk:-mt-4 border-border/60 bg-background/80 px-6 pt-5 pb-4 backdrop-blur-xl max-desk:-mx-4 max-desk:mb-4 max-desk:px-4 max-desk:pt-4 max-desk:pb-3">
        <div className="flex min-w-0 items-center gap-3">
          {!compact && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? "Masquer le menu" : "Afficher le menu"}
            >
              {sidebarOpen ? <PanelLeftClose /> : <PanelLeft />}
            </Button>
          )}

          {leading}
          <h1 className="min-w-0 flex-1 truncate font-heading text-2xl font-semibold tracking-tight max-desk:text-xl">
            {title}
          </h1>

          {hasFilters && !compact && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{filters}</div>
          )}

          {hasFilters && compact && (
            <Button
              variant="secondary"
              onClick={() => setFiltersOpen(true)}
              aria-haspopup="dialog"
              className="min-w-0 max-w-48 shrink"
            >
              <SlidersHorizontal className="size-4" />
              <span className="truncate">{filtersSummary || "Filtres"}</span>
            </Button>
          )}

          <PrivacyToggle />
        </div>

        {hasActions && !compact && (
          <div className="mt-4 flex flex-wrap gap-2">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <Button key={action.label} variant="secondary" onClick={action.onSelect}>
                  {Icon && <Icon />}
                  {action.label}
                </Button>
              );
            })}
          </div>
        )}
      </header>

      {hasFilters && compact && (
        <SidePanel
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          title="Filtres"
          footer={
            <Button className="w-full" onClick={() => setFiltersOpen(false)}>
              Terminé
            </Button>
          }
        >
          <div className="flex flex-col gap-4">{filters}</div>
        </SidePanel>
      )}

      {hasActions && compact && (
        <>
          <button
            type="button"
            aria-label={actions.length === 1 ? actions[0].label : "Actions rapides"}
            aria-haspopup={actions.length > 1 ? "dialog" : undefined}
            onClick={() => (actions.length === 1 ? actions[0].onSelect() : setActionsOpen(true))}
            className="fixed right-4 bottom-22 z-30 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform outline-none active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring desk:hidden"
          >
            <Plus className="size-6" />
          </button>

          <SidePanel open={actionsOpen} onOpenChange={setActionsOpen} title="Actions rapides">
            <div className="flex flex-col gap-2">
              {actions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.label}
                    variant="secondary"
                    size="lg"
                    className="h-12 justify-start text-base"
                    onClick={() => {
                      setActionsOpen(false);
                      action.onSelect();
                    }}
                  >
                    {Icon && <Icon />}
                    {action.label}
                  </Button>
                );
              })}
            </div>
          </SidePanel>
        </>
      )}
    </>
  );
}
