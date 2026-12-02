"use client";

import { bornesTrimestre, estWeekend, grilleMois, type Conge, type JourCalendrier } from "@/lib/calendrier";

const JOURS_SEMAINE = ["L", "M", "M", "J", "V", "S", "D"];
const POINTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"] as const;

interface Props {
  ancre: string;
  jours: JourCalendrier[];
  conges: Conge[];
  /** Index de couleur par projet (même ordre que la vue mois). */
  indexProjet: Map<string, number>;
  onChoisirMois: (iso: string) => void;
}

/** Vue trimestre : trois mini-mois côte à côte. Un clic sur un mois ouvre la vue mois sur ce mois. */
export function TrimestreVue({ ancre, jours, conges, indexProjet, onChoisirMois }: Props) {
  const { mois } = bornesTrimestre(ancre);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {mois.map((debutMois) => {
        const libelle = new Date(debutMois + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" });
        return (
          <section key={debutMois} className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onChoisirMois(debutMois)}
              className="self-start rounded-md px-1 text-left text-sm font-medium capitalize hover:text-primary"
            >
              {libelle}
            </button>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground">
              {JOURS_SEMAINE.map((j, i) => <span key={i}>{j}</span>)}
            </div>
            <div className="flex flex-col gap-1">
              {grilleMois(debutMois).map((semaine) => (
                <div key={semaine[0]} className="grid grid-cols-7 gap-1">
                  {semaine.map((date) => {
                    const dansMois = date.slice(0, 7) === debutMois.slice(0, 7);
                    const entrees = jours.filter((j) => j.date === date);
                    const conge = conges.find((c) => c.date_debut <= date && date <= c.date_fin);
                    const weekend = estWeekend(date);
                    return (
                      <div
                        key={date}
                        className={[
                          "flex aspect-square flex-col items-center justify-between rounded-md p-0.5 text-[11px] tabular-nums",
                          weekend ? "border border-dashed border-border/60" : "border border-border",
                          !dansMois && "opacity-30",
                          date === aujourdhui && "ring-1 ring-primary",
                        ].filter(Boolean).join(" ")}
                        style={conge ? { backgroundImage: "repeating-linear-gradient(135deg, var(--border) 0 3px, transparent 3px 6px)" } : undefined}
                        title={entrees.length ? `${entrees.length} créneau${entrees.length > 1 ? "x" : ""}` : undefined}
                      >
                        <span className="text-muted-foreground">{Number(date.slice(8, 10))}</span>
                        <span className="flex flex-wrap justify-center gap-0.5">
                          {!conge && entrees.slice(0, 3).map((e) => (
                            <span key={e.id} className={`size-1.5 rounded-full ${POINTS[(indexProjet.get(e.projet_id) ?? 0) % POINTS.length]}`} />
                          ))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
