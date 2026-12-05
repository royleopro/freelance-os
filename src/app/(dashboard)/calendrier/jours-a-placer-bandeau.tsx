"use client";

import { couleurDe } from "@/components/calendrier-bandes";
import { Button } from "@/components/ui/button";
import {
  formatJours,
  premierJourLibreDuMois,
  restesDuMois,
  type Conge,
  type EngagementMois,
  type JourCalendrier,
} from "@/lib/calendrier";
import { projetPlacable, type Engagement, type ProjetCalendrier } from "@/lib/calendrier-data";

interface Props {
  /** Mois affichés par la vue (un mois en vue mois ou semaine, trois en vue trimestre). */
  moisVue: string[];
  libelle: string;
  aujourdhui: string;
  engagements: Engagement[];
  lignes: EngagementMois[];
  jours: JourCalendrier[];
  conges: Conge[];
  projets: ProjetCalendrier[];
  couleursProjet: Map<string, string>;
  /** Filtre client : restreint les pastilles, pas les cartes. */
  filtre: string;
  onGerer: () => void;
  /** Clic sur une pastille : ouvre « Ajouter un jour » pré-rempli. */
  onPlacer: (engagement: Engagement, date: string | null) => void;
}

/**
 * Bandeau « À placer » : une pastille par engagement concerné par la période.
 * Un clic ouvre « Ajouter un jour » avec le projet et le premier jour libre du premier mois qui a un reste.
 */
export function JoursAPlacerBandeau({ moisVue, libelle, aujourdhui, engagements, lignes, jours, conges, projets, couleursProjet, filtre, onGerer, onPlacer }: Props) {
  const items = engagements
    .filter((e) => projetPlacable(projets.find((p) => p.id === e.projet_id)))
    .filter((e) => filtre === "tous" || e.projet_id === filtre)
    .map((e) => {
      const mois = moisVue.filter((m) => lignes.some((l) => l.engagement_id === e.id && l.mois === m));
      const prevus = lignes.filter((l) => l.engagement_id === e.id && moisVue.includes(l.mois)).reduce((s, l) => s + l.jours, 0);
      const restes = mois.map((m) => ({
        mois: m,
        reste: restesDuMois(lignes, jours, m, aujourdhui).find((r) => r.engagement_id === e.id)?.reste ?? 0,
      }));
      const reste = restes.reduce((s, r) => s + r.reste, 0);
      const premierAvecReste = restes.find((r) => r.reste > 0)?.mois ?? null;
      const poses = Math.max(0, prevus - reste);
      return { e, prevus, reste, poses, premierAvecReste };
    })
    .filter((i) => i.prevus > 0);

  const nomProjet = (id: string) => projets.find((p) => p.id === id)?.nom ?? "Projet supprimé";

  return (
    <div className="mb-3 flex flex-col gap-2 rounded-xl border border-dashed border-border p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">À placer <span className="font-normal text-muted-foreground capitalize">· {libelle}</span></span>
        <Button variant="ghost" size="sm" onClick={onGerer}>Gérer</Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Rien à placer sur cette période.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.map(({ e, prevus, reste, poses, premierAvecReste }) => {
            const complet = reste === 0;
            const pct = prevus > 0 ? Math.min(100, (poses / prevus) * 100) : 0;
            const contenu = (
              <span className="flex min-w-0 flex-col gap-1 text-left">
                <span className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: couleurDe(couleursProjet, e.projet_id) }} aria-hidden />
                  <span className="truncate font-medium">{nomProjet(e.projet_id)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {complet ? "✓ Complet" : `${formatJours(reste)} à placer · sur ${formatJours(prevus)}`}
                  </span>
                </span>
                <span className="h-1 w-40 overflow-hidden rounded-full bg-secondary">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </span>
              </span>
            );
            return complet ? (
              <div key={e.id} className="rounded-lg border border-border px-3 py-2">{contenu}</div>
            ) : (
              <button
                key={e.id}
                type="button"
                onClick={() => onPlacer(e, premierAvecReste ? premierJourLibreDuMois(premierAvecReste, aujourdhui, jours, conges) : null)}
                className="rounded-lg border border-border px-3 py-2 hover:bg-secondary"
                aria-label={`Placer un jour pour ${nomProjet(e.projet_id)}`}
              >
                {contenu}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

}
