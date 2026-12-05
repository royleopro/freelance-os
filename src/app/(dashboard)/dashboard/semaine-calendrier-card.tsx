"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CongeBande, DemiJournees, DetailConge, DetailJour, InfoBulle, type EvenementAffiche } from "@/components/calendrier-bandes";
import { ajouterJours, estEnConge, estWeekend, formatJours, lundiDe, plageDates, statsPeriode, valeurCreneau, type Conge, type JourCalendrier } from "@/lib/calendrier";
import { chargerPeriode, chargerProjets, etatGoogle, evenementsGoogle, type ProjetCalendrier } from "@/lib/calendrier-data";
import { varCouleurProjet } from "@/lib/projet-couleur";

function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10);
}

function libelleColonne(date: string): { jour: string; numero: number } {
  const jour = new Date(date + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
  return { jour, numero: Number(date.slice(8, 10)) };
}

/** Carte « Cette semaine » du Dashboard : lecture seule, même rendu que la vue semaine du calendrier. */
export function SemaineCalendrierCard() {
  const [ancre, setAncre] = useState<string>(aujourdhui);
  const [projets, setProjets] = useState<ProjetCalendrier[]>([]);
  const [jours, setJours] = useState<JourCalendrier[]>([]);
  const [conges, setConges] = useState<Conge[]>([]);
  const [evenementsG, setEvenementsG] = useState<EvenementAffiche[]>([]);

  const lundi = lundiDe(ancre);
  const dimanche = ajouterJours(lundi, 6);
  const semaine = useMemo(() => plageDates(lundi, dimanche), [lundi, dimanche]);

  useEffect(() => {
    let annule = false;
    Promise.all([chargerProjets(), chargerPeriode(lundi, dimanche)])
      .then(([p, periode]) => {
        if (annule) return;
        setProjets(p);
        setJours(periode.jours);
        setConges(periode.conges);
      })
      .catch(() => {
        // La carte reste vide plutôt que de bloquer le Dashboard.
      });
    // Événements Google : seulement si la connexion est active (informatif).
    etatGoogle()
      .then((e) => (e.connecte ? evenementsGoogle(lundi, dimanche) : []))
      .then((evts) => { if (!annule) setEvenementsG(evts); })
      .catch(() => { if (!annule) setEvenementsG([]); });
    return () => { annule = true; };
  }, [lundi, dimanche]);

  const couleursProjet = useMemo(() => new Map(projets.map((p) => [p.id, varCouleurProjet(p)])), [projets]);
  const nomProjet = (id: string) => projets.find((p) => p.id === id)?.nom ?? "Projet supprimé";

  const stats = statsPeriode(jours, conges, lundi, dimanche, aujourdhui());

  // Total par projet sur la semaine.
  const parProjet = new Map<string, number>();
  for (const j of jours) parProjet.set(j.projet_id, (parProjet.get(j.projet_id) ?? 0) + valeurCreneau(j.creneau));

  // Week-end affiché seulement s'il contient une entrée ou un congé.
  const colonnes = semaine.filter((d) => !estWeekend(d) || jours.some((j) => j.date === d) || estEnConge(conges, d));

  const titre = `${libelleColonne(lundi).numero} – ${libelleColonne(dimanche).numero} ${new Date(dimanche + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" })}`;

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-heading text-xl font-medium">Cette semaine</CardTitle>
          <CardDescription>{titre}</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Semaine précédente" onClick={() => setAncre((a) => ajouterJours(a, -7))}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" onClick={() => setAncre(aujourdhui())}>Aujourd&apos;hui</Button>
          <Button variant="outline" size="icon" aria-label="Semaine suivante" onClick={() => setAncre((a) => ajouterJours(a, 7))}>
            <ChevronRight className="size-4" />
          </Button>
          <Link href="/calendrier" className="inline-flex h-10 items-center rounded-lg border border-border px-3 text-sm hover:bg-secondary">
            Ouvrir le calendrier
          </Link>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {colonnes.map((date) => {
            const { jour, numero } = libelleColonne(date);
            const entrees = jours.filter((j) => j.date === date);
            const evts = evenementsG.filter((e) => e.date === date);
            const conge = conges.find((c) => c.date_debut <= date && date <= c.date_fin);
            const estAujourdhui = date === aujourdhui();
            const detailJour = <DetailJour date={date} entrees={entrees} evenements={evts} nomProjet={nomProjet} />;
            return (
              <div key={date} className="flex min-w-0 flex-col gap-2">
                <InfoBulle contenu={detailJour}>
                  <div className="flex min-w-0 items-center gap-1.5 text-sm">
                    <span className="shrink-0 capitalize text-muted-foreground">{jour}</span>
                    <span className={estAujourdhui ? "shrink-0 rounded-full bg-primary px-2 text-primary-foreground tabular-nums" : "shrink-0 tabular-nums"}>{numero}</span>
                    {evts.length === 1 && <span className="min-w-0 truncate text-[11px] text-muted-foreground">{evts[0].titre}</span>}
                    {evts.length > 1 && <span className="shrink-0 text-[11px] text-muted-foreground">{evts.length} évén.</span>}
                  </div>
                </InfoBulle>
                <div className="flex h-72 flex-col">
                  {conge ? (
                    <InfoBulle contenu={<DetailConge conge={conge} />}>
                      <CongeBande type={conge.type} libelle={conge.libelle} />
                    </InfoBulle>
                  ) : (
                    <DemiJournees
                      date={date}
                      entrees={entrees}
                      evenements={evts}
                      nomProjet={nomProjet}
                      couleursProjet={couleursProjet}
                      weekend={estWeekend(date)}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-sm">
          <span><span className="tabular-nums">{formatJours(stats.consacres)}</span> consacrés</span>
          <span><span className="tabular-nums">{formatJours(stats.libres)}</span> libres</span>
          {[...parProjet.entries()].map(([id, total]) => (
            <span key={id} className="flex items-center gap-1.5 text-muted-foreground">
              <span className="truncate">{nomProjet(id)}</span>
              <span className="tabular-nums text-foreground">{formatJours(total)}</span>
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
