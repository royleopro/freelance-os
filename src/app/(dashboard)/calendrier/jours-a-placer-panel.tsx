"use client";

import { Pencil, Plus } from "lucide-react";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { posesProjetMois, type EngagementMois, type JourCalendrier } from "@/lib/calendrier";
import { projetPlacable, type Engagement, type ProjetCalendrier } from "@/lib/calendrier-data";

function libelleMois(iso: string) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" });
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projets: ProjetCalendrier[];
  engagements: Engagement[];
  lignes: EngagementMois[];
  entrees: JourCalendrier[];
  onEditer: (engagement: Engagement) => void;
  onAjouter: () => void;
}

/** Liste des engagements « jours à placer », avec leur avancement. */
export function JoursAPlacerPanel({ open, onOpenChange, projets, engagements, lignes, entrees, onEditer, onAjouter }: Props) {
  return (
    <SidePanel open={open} onOpenChange={onOpenChange} title="Jours à placer">
      <div className="flex flex-col gap-4">
        {engagements.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucun jour à placer pour l&apos;instant.</p>
        )}
        {engagements.filter((e) => projetPlacable(projets.find((p) => p.id === e.projet_id))).map((e) => {
          const nom = projets.find((p) => p.id === e.projet_id)?.nom ?? "Projet supprimé";
          const mois = lignes.filter((l) => l.engagement_id === e.id).map((l) => l.mois);
          const poses = mois.reduce((s, m) => s + posesProjetMois(entrees, e.projet_id, m), 0);
          const pct = e.total_jours > 0 ? Math.min(100, (poses / e.total_jours) * 100) : 0;
          return (
            <div key={e.id} className="flex flex-col gap-2 rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{nom}</span>
                  <span className="text-xs text-muted-foreground">
                    {e.source === "devis" ? "Devis" : "Saisie manuelle"} · {libelleMois(e.mois_debut)} – {libelleMois(e.mois_fin)} · {e.total_jours} j
                  </span>
                </div>
                <Button variant="ghost" size="icon" aria-label={`Modifier les jours à placer de ${nom}`} onClick={() => onEditer(e)}>
                  <Pencil className="size-4" />
                </Button>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">{poses} j posés sur {e.total_jours} j</span>
            </div>
          );
        })}
        <Button variant="outline" className="self-start" onClick={onAjouter}>
          <Plus data-icon="inline-start" /> Ajouter des jours à placer
        </Button>
      </div>
    </SidePanel>
  );
}
