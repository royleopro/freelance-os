"use client";

import type { ReactNode } from "react";
import { bornesTrimestre, estWeekend, grilleMois, type Conge, type JourCalendrier } from "@/lib/calendrier";
import { COULEUR_INCONNUE, DetailConge, DetailJour, InfoBulle, couleurDe, styleTeinteProjet, type EvenementAffiche } from "@/components/calendrier-bandes";
import { cn } from "@/lib/utils";

const JOURS_SEMAINE = ["L", "M", "M", "J", "V", "S", "D"];

interface Props {
  ancre: string;
  jours: JourCalendrier[];
  conges: Conge[];
  /** Événements Google affichés (déjà filtrés selon l'interrupteur). */
  evenements: EvenementAffiche[];
  /** Couleur de chaque projet (var(--project-*)), par id. */
  couleursProjet: Map<string, string>;
  nomProjet: (id: string) => string;
  onChoisirMois: (iso: string) => void;
  /** Clic sur une case vide ou sur le numéro du jour : ouvre le dialogue du jour. */
  onOuvrirJour: (date: string) => void;
  /** Clic sur une réservation : ouvre sa modification. */
  onEditer: (entree: JourCalendrier) => void;
  /** Clic sur un congé : ouvre sa modification. */
  onEditerConge: (conge: Conge) => void;
}

/**
 * Une moitié de journée, en petit bloc sans libellé : coloré si réservée, discret si libre.
 * Survol : détail de la moitié. Clic : modifier la réservation, ou créer si libre.
 */
function Moitie({
  libelle,
  date,
  entree,
  couleur,
  detail,
  onEditer,
  onCreer,
}: {
  libelle: "AM" | "PM";
  date: string;
  entree: JourCalendrier | undefined;
  couleur: string;
  detail: ReactNode;
  onEditer: (e: JourCalendrier) => void;
  onCreer: (date: string) => void;
}) {
  return (
    <InfoBulle contenu={detail} className="flex-1">
      <button
        type="button"
        onClick={(ev) => { ev.stopPropagation(); if (entree) onEditer(entree); else onCreer(date); }}
        className={cn(
          "min-h-3 w-full flex-1 rounded-sm hover:brightness-110",
          !entree && "bg-secondary/50 hover:bg-secondary"
        )}
        style={entree ? styleTeinteProjet(couleur) : undefined}
        aria-label={`${libelle === "AM" ? "Matin" : "Après-midi"} du ${date}${entree ? ", modifier" : ", ajouter"}`}
      />
    </InfoBulle>
  );
}

/** Vue trimestre : trois mois consécutifs. Matin (AM) et après-midi (PM) visibles, colorés par projet. */
export function TrimestreVue({ ancre, jours, conges, evenements, couleursProjet, nomProjet, onChoisirMois, onOuvrirJour, onEditer, onEditerConge }: Props) {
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
                    const evts = evenements.filter((e) => e.date === date);
                    const jourComplet = entrees.find((e) => e.creneau === "jour");
                    const matin = jourComplet ?? entrees.find((e) => e.creneau === "matin");
                    const apres = jourComplet ?? entrees.find((e) => e.creneau === "apres_midi");
                    const weekend = estWeekend(date);
                    const couleurDuJour = (e: JourCalendrier | undefined) => (e ? couleurDe(couleursProjet, e.projet_id) : COULEUR_INCONNUE);
                    const estAujourdhui = date === aujourdhui;
                    const detailJour = <DetailJour date={date} entrees={entrees} evenements={evts} nomProjet={nomProjet} />;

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
                        <InfoBulle contenu={detailJour}>
                          <span className={cn("px-0.5 leading-none", estAujourdhui ? "text-primary" : "text-muted-foreground")}>
                            {Number(date.slice(8, 10))}
                          </span>
                        </InfoBulle>
                        {conge ? (
                          <InfoBulle contenu={<DetailConge conge={conge} />}>
                            <button
                              type="button"
                              onClick={(ev) => { ev.stopPropagation(); onEditerConge(conge); }}
                              className="min-h-3 w-full flex-1 cursor-pointer rounded-sm"
                              aria-label={`${conge.type === "conges" ? "Congés" : "Indisponible"} du ${date}, modifier`}
                            />
                          </InfoBulle>
                        ) : (
                          <>
                            <Moitie
                              libelle="AM"
                              date={date}
                              entree={matin}
                              couleur={couleurDuJour(matin)}
                              detail={<DetailJour date={date} entrees={entrees} evenements={evts} nomProjet={nomProjet} moitie="AM" />}
                              onEditer={onEditer}
                              onCreer={onOuvrirJour}
                            />
                            <Moitie
                              libelle="PM"
                              date={date}
                              entree={apres}
                              couleur={couleurDuJour(apres)}
                              detail={<DetailJour date={date} entrees={entrees} evenements={evts} nomProjet={nomProjet} moitie="PM" />}
                              onEditer={onEditer}
                              onCreer={onOuvrirJour}
                            />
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
