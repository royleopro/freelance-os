"use client";

import { bornesTrimestre, estWeekend, grilleMois, type Conge, type JourCalendrier } from "@/lib/calendrier";
import { DetailConge, DetailEntree, InfoBulle, teinteProjet } from "@/components/calendrier-bandes";
import { cn } from "@/lib/utils";

const JOURS_SEMAINE = ["L", "M", "M", "J", "V", "S", "D"];

interface Props {
  ancre: string;
  jours: JourCalendrier[];
  conges: Conge[];
  /** Index de couleur par projet (même ordre que la vue mois). */
  indexProjet: Map<string, number>;
  nomProjet: (id: string) => string;
  onChoisirMois: (iso: string) => void;
  /** Clic sur une case vide ou sur le numéro du jour : ouvre le dialogue du jour. */
  onOuvrirJour: (date: string) => void;
  /** Clic sur une réservation : ouvre sa modification. */
  onEditer: (entree: JourCalendrier) => void;
}

/** Une moitié de journée (AM ou PM) : réservée (colorée, cliquable) ou libre. */
function Moitie({
  libelle,
  entree,
  projet,
  couleur,
  onEditer,
}: {
  libelle: "AM" | "PM";
  entree: JourCalendrier | undefined;
  projet: string;
  couleur: string;
  onEditer: (e: JourCalendrier) => void;
}) {
  if (!entree) {
    return <div className="min-h-3 flex-1 rounded-sm" aria-hidden />;
  }
  return (
    <InfoBulle contenu={<DetailEntree entree={entree} projet={projet} />}>
      <button
        type="button"
        onClick={(ev) => { ev.stopPropagation(); onEditer(entree); }}
        className={cn("flex min-h-3 flex-1 items-center justify-center rounded-sm text-[8px] leading-none font-medium hover:brightness-110", couleur)}
        aria-label={`${libelle} réservé, modifier`}
      >
        {libelle}
      </button>
    </InfoBulle>
  );
}

/** Vue trimestre : trois mois consécutifs. Matin (AM) et après-midi (PM) visibles, colorés par projet. */
export function TrimestreVue({ ancre, jours, conges, indexProjet, nomProjet, onChoisirMois, onOuvrirJour, onEditer }: Props) {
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
                    const conge = conges.find((c) => c.date_debut <= date && date <= c.date_fin);
                    const entrees = jours.filter((j) => j.date === date);
                    const jourComplet = entrees.find((e) => e.creneau === "jour");
                    const matin = jourComplet ?? entrees.find((e) => e.creneau === "matin");
                    const apres = jourComplet ?? entrees.find((e) => e.creneau === "apres_midi");
                    const weekend = estWeekend(date);
                    const indexDuJour = (e: JourCalendrier | undefined) => (e ? indexProjet.get(e.projet_id) ?? 0 : 0);
                    const estAujourdhui = date === aujourdhui;

                    return (
                      <div
                        key={date}
                        role="button"
                        tabIndex={0}
                        onClick={() => onOuvrirJour(date)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOuvrirJour(date); } }}
                        aria-label={`${Number(date.slice(8, 10))} ${libelle}`}
                        className={cn(
                          "flex min-h-14 cursor-pointer flex-col gap-0.5 rounded-md p-0.5 text-[10px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                          weekend ? "border border-dashed border-border/60" : "border border-border",
                          !dansMois && "opacity-30",
                          estAujourdhui && "ring-1 ring-primary"
                        )}
                        style={conge ? { backgroundImage: "repeating-linear-gradient(135deg, var(--border) 0 3px, transparent 3px 6px)" } : undefined}
                      >
                        <span className={cn("px-0.5 leading-none", estAujourdhui ? "text-primary" : "text-muted-foreground")}>
                          {Number(date.slice(8, 10))}
                        </span>
                        {conge ? (
                          <InfoBulle contenu={<DetailConge conge={conge} />}>
                            <span className="flex-1" />
                          </InfoBulle>
                        ) : (
                          <>
                            <Moitie libelle="AM" entree={matin} projet={matin ? nomProjet(matin.projet_id) : ""} couleur={teinteProjet(indexDuJour(matin))} onEditer={onEditer} />
                            <Moitie libelle="PM" entree={apres} projet={apres ? nomProjet(apres.projet_id) : ""} couleur={teinteProjet(indexDuJour(apres))} onEditer={onEditer} />
                          </>
                        )}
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
