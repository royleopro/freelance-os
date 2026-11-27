"use client";

import { Eye, EyeOff } from "lucide-react";
import { usePrivacyMode } from "@/lib/privacy-context";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** Bouton œil du header : masque les montants (flou), état mémorisé. */
export function PrivacyToggle() {
  const { isHidden, toggle } = usePrivacyMode();
  const label = isHidden ? "Afficher les montants" : "Masquer les montants";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={toggle}
            aria-label={label}
            aria-pressed={isHidden}
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary transition-colors outline-none hover:bg-secondary-hover focus-visible:ring-3 focus-visible:ring-ring/50",
              isHidden ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {isHidden ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        }
      />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
