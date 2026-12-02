"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CalendarPlus, ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Share2, Umbrella } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard, KpiGrid } from "@/components/kpi-card";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CongeBande, CreneauBande, couleurProjet, DemiJournees, DetailConge, DetailJour, InfoBulle } from "@/components/calendrier-bandes";
import {
  ajouterJours,
  bornesMois,
  bornesTrimestre,
  estWeekend,
  formatJours,
  grilleMois,
  lundiDe,
  plageDates,
  premierDuMois,
  resteSurMois,
  soldeLibres,
  statsPeriode,
  type Conge,
  type Creneau,
  type EngagementMois,
  type JourCalendrier,
} from "@/lib/calendrier";
import { EngagementPanel } from "./engagement-panel";
import { JoursAPlacerPanel } from "./jours-a-placer-panel";
import { JoursAPlacerBandeau } from "./jours-a-placer-bandeau";
import {
  chargerEngagements,
  chargerPeriode,
  chargerProjets,
  type Engagement,
  etatGoogle,
  evenementsGoogle,
  synchroniserGoogle,
  type EtatGoogle,
  type EvenementGoogle,
  projetPlacable,
  type ProjetCalendrier,
} from "@/lib/calendrier-data";
import { JourPanel } from "./jour-panel";
import { CongesPanel } from "./conges-panel";
import { PartagePanel } from "./partage-panel";
import { TrimestreVue } from "./trimestre-vue";

type Vue = "semaine" | "mois" | "trimestre";

const JOURS_SEMAINE = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10);
}

function libelleMois(iso: string): string {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
}

function libelleSemaine(lundi: string): string {
  const f = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
  return `${f(lundi)} – ${f(ajouterJours(lundi, 6))}`;
}

/** Ce qu'on ouvre dans le panneau jour : une réservation à modifier, ou une création (date, onglet). */
interface OuvertureJour {
  entree?: JourCalendrier | null;
  date?: string;
  creneau?: Creneau;
  mode?: "jour" | "conges";
  /** Projet pré-sélectionné (clic sur une pastille « À placer »). */
  projetDefaut?: string;
}

/** Mois précédent / suivant en gardant le jour du mois quand c'est possible. */
function moisDecale(iso: string, nbMois: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const cible = new Date(Date.UTC(y, m - 1 + nbMois, 1));
  const dernier = new Date(Date.UTC(cible.getUTCFullYear(), cible.getUTCMonth() + 1, 0)).getUTCDate();
  return `${cible.getUTCFullYear()}-${String(cible.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(d, dernier)).padStart(2, "0")}`;
}

function libelleCreneau(c: Creneau): string {
  return c === "jour" ? "Journée" : c === "matin" ? "Matin" : "Après-midi";
}

export default function CalendrierPage() {
  const [vue, setVue] = useState<Vue>("mois");
  const [ancre, setAncre] = useState<string>(aujourdhui);
  const [filtre, setFiltre] = useState<string>("tous");
  const [projets, setProjets] = useState<ProjetCalendrier[]>([]);
  const [jours, setJours] = useState<JourCalendrier[]>([]);
  const [conges, setConges] = useState<Conge[]>([]);
  const [chargement, setChargement] = useState(true);

  // Google Agenda (phase B) : affichage informatif des événements, synchronisation des créneaux bloquants.
  const [google, setGoogle] = useState<EtatGoogle | null>(null);
  const [evenementsG, setEvenementsG] = useState<EvenementGoogle[]>([]);
  const [afficherGoogle, setAfficherGoogle] = useState(true);
  const [synchronisation, setSynchronisation] = useState(false);
  const googleConnecte = google?.connecte === true;

  // Jours à placer (§2 bis) : engagements sans date, répartis par mois.
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [lignes, setLignes] = useState<EngagementMois[]>([]);
  const [listeAPlacer, setListeAPlacer] = useState(false);
  const [engagementPanel, setEngagementPanel] = useState<{ engagement?: Engagement | null; projet?: string } | null>(null);
  const [versionEngagement, setVersionEngagement] = useState(0);

  function ouvrirEngagement(engagement: Engagement | null, projet?: string) {
    setVersionEngagement((v) => v + 1);
    setEngagementPanel({ engagement, projet });
  }

  const [jourPanel, setJourPanel] = useState<OuvertureJour | null>(null);
  const [congesOpen, setCongesOpen] = useState(false);
  const [partageOpen, setPartageOpen] = useState(false);
  const [jourDetail, setJourDetail] = useState<string | null>(null);
  // Chaque ouverture remonte le panneau (clé) pour repartir d'un formulaire propre.
  const [versionJour, setVersionJour] = useState(0);
  const [versionConges, setVersionConges] = useState(0);
  const [congeEdition, setCongeEdition] = useState<Conge | null>(null);

  function ouvrirJour(p: OuvertureJour) {
    setVersionJour((v) => v + 1);
    setJourPanel(p);
  }

  /** Clic sur une case : case vide → panneau d'ajout directement ; case avec réservation ou congé → dialogue du jour. */
  function cliqueJour(date: string) {
    const occupee = joursFiltres.some((j) => j.date === date) || conges.some((c) => c.date_debut <= date && date <= c.date_fin);
    if (occupee) setJourDetail(date);
    else ouvrirJour({ date });
  }

  /** Ouvre le panneau congés : en ajout sans argument, ou en modification d'une période existante. */
  function ouvrirConges(c?: Conge | null) {
    setVersionConges((v) => v + 1);
    setCongeEdition(c ?? null);
    setCongesOpen(true);
  }

  // Grille affichée et période des statistiques.
  const { grille, debutStats, finStats, libelle } = useMemo(() => {
    if (vue === "mois") {
      const b = bornesMois(ancre);
      return { grille: grilleMois(ancre), debutStats: b.debut, finStats: b.fin, libelle: libelleMois(ancre) };
    }
    if (vue === "trimestre") {
      const t = bornesTrimestre(ancre);
      // Les grilles des trois mois, pour charger toute la période en une fois.
      return {
        grille: t.mois.flatMap((m) => grilleMois(m)),
        debutStats: t.debut,
        finStats: t.fin,
        libelle: t.libelle,
      };
    }
    const lundi = lundiDe(ancre);
    return {
      grille: [plageDates(lundi, ajouterJours(lundi, 6))],
      debutStats: lundi,
      finStats: ajouterJours(lundi, 6),
      libelle: libelleSemaine(lundi),
    };
  }, [vue, ancre]);

  const debutGrille = grille[0][0];
  const finGrille = grille[grille.length - 1][6];

  const recharger = useCallback(async () => {
    try {
      const [p, periode, eng] = await Promise.all([
        chargerProjets(),
        chargerPeriode(debutGrille, finGrille),
        chargerEngagements(),
      ]);
      setProjets(p);
      setJours(periode.jours);
      setConges(periode.conges);
      setEngagements(eng.engagements);
      setLignes(eng.lignes);
    } catch {
      toast.error("Impossible de charger le calendrier.");
    } finally {
      setChargement(false);
    }
    if (googleConnecte) {
      try {
        setEvenementsG(await evenementsGoogle(debutGrille, finGrille));
      } catch {
        setGoogle({ connecte: false, raison: "expire" });
      }
    }
  }, [debutGrille, finGrille, googleConnecte]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  useEffect(() => {
    let annule = false;
    etatGoogle().then((e) => { if (!annule) setGoogle(e); });
    return () => { annule = true; };
  }, []);

  /** Synchronise la période affichée avec Google (si connecté), puis recharge. */
  const synchroniser = useCallback(async (afficherResultat: boolean) => {
    if (!googleConnecte) return recharger();
    setSynchronisation(true);
    try {
      const r = await synchroniserGoogle();
      if (afficherResultat) {
        const total = r.crees + r.misesAJour + r.supprimes;
        toast.success(total ? `Google Agenda à jour · ${r.crees} créé${r.crees > 1 ? "s" : ""}, ${r.misesAJour} mis à jour, ${r.supprimes} supprimé${r.supprimes > 1 ? "s" : ""}` : "Google Agenda déjà à jour");
      }
    } catch {
      setGoogle({ connecte: false, raison: "expire" });
      toast.error("Synchronisation Google impossible. Reconnecte-toi dans Paramètres.");
    } finally {
      setSynchronisation(false);
    }
    await recharger();
  }, [googleConnecte, debutGrille, finGrille, recharger]);

  const indexProjet = useMemo(() => new Map(projets.map((p, i) => [p.id, i])), [projets]);
  const nomProjet = useCallback((id: string) => projets.find((p) => p.id === id)?.nom ?? "Projet supprimé", [projets]);

  const joursFiltres = useMemo(
    () => (filtre === "tous" ? jours : jours.filter((j) => j.projet_id === filtre)),
    [jours, filtre]
  );

  const stats = useMemo(
    () => statsPeriode(jours, conges, debutStats, finStats, aujourdhui()),
    [jours, conges, debutStats, finStats]
  );

  // Mois affichés par la vue : un mois (mois, semaine), trois (trimestre). Les cartes ne prennent que la vue mois et trimestre.
  const moisVue = useMemo(
    () => (vue === "trimestre" ? bornesTrimestre(ancre).mois : [premierDuMois(ancre)]),
    [vue, ancre]
  );
  // Même périmètre que le bandeau : seuls les projets en cours ou en prospection comptent.
  const lignesPlacables = useMemo(
    () => lignes.filter((l) => projetPlacable(projets.find((p) => p.id === l.projet_id))),
    [lignes, projets]
  );
  const resteVue = useMemo(
    () => (vue === "semaine" ? 0 : resteSurMois(lignesPlacables, jours, moisVue, aujourdhui())),
    [vue, lignesPlacables, jours, moisVue]
  );
  const libreAffiche = soldeLibres(stats.libres, resteVue);
  const libelleBandeau = vue === "semaine" ? `${libelleMois(ancre)} · sur le mois` : libelle;

  const entreesDuJour = jourDetail ? joursFiltres.filter((j) => j.date === jourDetail) : [];
  const congeDuJour = jourDetail ? conges.find((c) => c.date_debut <= jourDetail && jourDetail <= c.date_fin) : undefined;
  const googleDuJour = (date: string) => (afficherGoogle ? evenementsG.filter((e) => e.date === date) : []);

  function decaler(sens: -1 | 1) {
    setAncre((a) => {
      // Mois et trimestre glissent d'un mois ; la semaine d'une semaine.
      if (vue === "mois" || vue === "trimestre") return moisDecale(a, sens);
      return ajouterJours(a, 7 * sens);
    });
  }

  return (
    <>
      <PageHeader
        title="Calendrier"
        actions={[
          { label: "Ajouter un jour", icon: CalendarPlus, onSelect: () => ouvrirJour({}) },
          { label: "Ajouter des congés", icon: Umbrella, onSelect: () => ouvrirJour({ mode: "conges" }) },
          { label: "Partager", icon: Share2, onSelect: () => setPartageOpen(true) },
        ]}
      />

      <div className="flex flex-col gap-4">
        {google?.raison === "expire" && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            Connexion Google expirée. <Link href="/parametres" className="underline">Reconnecter dans Paramètres › Intégrations</Link>.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Précédent" onClick={() => decaler(-1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <span className="min-w-40 text-center font-medium capitalize">{libelle}</span>
          <Button variant="outline" size="icon" aria-label="Suivant" onClick={() => decaler(1)}>
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="outline" onClick={() => setAncre(aujourdhui())}>Aujourd&apos;hui</Button>
          <Select
            value={filtre}
            items={[{ value: "tous", label: "Tous les projets" }, ...projets.map((p) => ({ value: p.id, label: p.nom }))]}
            onValueChange={(v) => setFiltre(v ?? "tous")}
          >
            <SelectTrigger className="w-56" aria-label="Filtrer par projet"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous les projets</SelectItem>
              {projets.map((p) => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
            </SelectContent>
          </Select>
          {googleConnecte && (
            <>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Switch checked={afficherGoogle} onCheckedChange={(v) => setAfficherGoogle(Boolean(v))} aria-label="Afficher les événements Google" />
                Événements Google
              </label>
              <Button variant="outline" onClick={() => synchroniser(true)} disabled={synchronisation}>
                <RefreshCw data-icon="inline-start" className={synchronisation ? "animate-spin" : ""} />
                {synchronisation ? "Synchronisation…" : "Synchroniser"}
              </Button>
            </>
          )}
          <div className="ml-auto">
            <Segmented
              label="Vue"
              value={vue}
              onChange={setVue}
              options={[
                { value: "semaine", label: "Semaine" },
                { value: "mois", label: "Mois" },
                { value: "trimestre", label: "Trimestre" },
              ]}
            />
          </div>
        </div>

        <KpiGrid className="xl:grid-cols-3">
          <KpiCard
            label="Jours consacrés"
            value={formatJours(stats.consacres + resteVue)}
            footer={
              <>
                dont {formatJours(stats.consacresAVenir)} à venir
                {resteVue > 0 && <> · {formatJours(resteVue)} à placer</>}
              </>
            }
          />
          <KpiCard
            label="Congés"
            value={formatJours(stats.congesJours)}
            footer={stats.congesJours > 0 ? "jours ouvrés de congé posés" : "aucun congé posé"}
          />
          <KpiCard
            label="Jours libres"
            value={<span className={libreAffiche < 0 ? "text-destructive" : undefined}>{formatJours(libreAffiche)}</span>}
            footer={
              <>
                {libreAffiche < 0 ? "plus de jours à placer que de jours libres" : "à partir d'aujourd'hui"}
                {resteVue > 0 && <> · après {formatJours(resteVue)} à placer</>}
              </>
            }
          />
        </KpiGrid>

        <Card>
          <CardContent className="p-3">
            {!chargement && (
              <JoursAPlacerBandeau
                moisVue={moisVue}
                libelle={libelleBandeau}
                aujourdhui={aujourdhui()}
                engagements={engagements}
                lignes={lignes}
                jours={jours}
                conges={conges}
                projets={projets}
                indexProjet={indexProjet}
                filtre={filtre}
                onGerer={() => setListeAPlacer(true)}
                onPlacer={(e, date) => ouvrirJour({ date: date ?? undefined, projetDefaut: e.projet_id })}
              />
            )}
            {chargement ? (
              <p className="py-12 text-center text-sm text-muted-foreground">Chargement…</p>
            ) : vue === "trimestre" ? (
              <TrimestreVue
                ancre={ancre}
                jours={joursFiltres}
                conges={conges}
                indexProjet={indexProjet}
                evenements={afficherGoogle ? evenementsG : []}
                nomProjet={nomProjet}
                onChoisirMois={(m) => { setAncre(m); setVue("mois"); }}
                onOuvrirJour={cliqueJour}
                onEditer={(e) => ouvrirJour({ entree: e })}
                onEditerConge={(c) => ouvrirConges(c)}
              />
            ) : (
              <>
                {vue === "mois" && (
                  <div className="mb-2 grid grid-cols-7 gap-2 text-xs text-muted-foreground">
                    {JOURS_SEMAINE.map((j) => <span key={j} className="px-1">{j}</span>)}
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  {grille.map((semaine, i) => (
                    <div key={i} className={vue === "mois" ? "grid grid-cols-7 gap-2" : "grid grid-cols-1 gap-2 sm:grid-cols-7"}>
                      {semaine.map((date) => {
                        const dansMois = vue === "semaine" || date.slice(0, 7) === ancre.slice(0, 7);
                        const entrees = joursFiltres.filter((j) => j.date === date);
                        const evtsG = googleDuJour(date);
                        const conge = conges.find((c) => c.date_debut <= date && date <= c.date_fin);
                        const weekend = estWeekend(date);
                        const estAujourdhui = date === aujourdhui();
                        return (
                          <div
                            key={date}
                            role="button"
                            tabIndex={0}
                            aria-label={`${new Date(date + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}${entrees.length ? `, ${entrees.length} créneau${entrees.length > 1 ? "x" : ""}` : ""}`}
                            onClick={() => cliqueJour(date)}
                            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cliqueJour(date); } }}
                            className={[
                              "flex min-h-24 cursor-pointer flex-col gap-1 rounded-lg border p-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                              vue === "semaine" ? "sm:min-h-64" : "",
                              weekend ? "border-dashed border-border/60 bg-transparent" : "border-border bg-card",
                              !dansMois && "opacity-40",
                            ].join(" ")}
                          >
                            <InfoBulle contenu={<DetailJour date={date} entrees={entrees} evenements={evtsG} nomProjet={nomProjet} />}>
                              <span className="flex items-center text-xs tabular-nums">
                                <span className={estAujourdhui ? "rounded-full bg-primary px-1.5 text-primary-foreground" : "text-muted-foreground"}>
                                  {Number(date.slice(8, 10))}
                                </span>
                              </span>
                            </InfoBulle>
                            {conge && (
                              <InfoBulle contenu={<DetailConge conge={conge} />}>
                                <CongeBande
                                  type={conge.type}
                                  libelle={conge.libelle}
                                  compact={vue === "mois"}
                                  onClick={(ev) => { ev.stopPropagation(); ouvrirConges(conge); }}
                                />
                              </InfoBulle>
                            )}
                            {!conge && (
                              <DemiJournees
                                date={date}
                                entrees={entrees}
                                evenements={evtsG}
                                nomProjet={nomProjet}
                                indexProjet={indexProjet}
                                weekend={weekend}
                              />
                            )}
                            {!conge && vue === "semaine" && entrees.length === 0 && !weekend && (
                              <div className="flex-1 rounded-md border border-dashed border-border/60" />
                            )}
                            {!conge && vue === "semaine" && entrees.map((e) => (
                              <InfoBulle
                                key={e.id}
                                contenu={
                                  <DetailJour
                                    date={date}
                                    entrees={entrees}
                                    evenements={evtsG}
                                    nomProjet={nomProjet}
                                    moitie={e.creneau === "jour" ? undefined : e.creneau === "matin" ? "AM" : "PM"}
                                  />
                                }
                              >
                                <CreneauBande
                                  creneau={e.creneau}
                                  lieu={e.lieu}
                                  projet={nomProjet(e.projet_id)}
                                  couleur={couleurProjet(indexProjet.get(e.projet_id) ?? 0)}
                                  note={e.note}
                                  compact={false}
                                  onClick={(ev) => { ev.stopPropagation(); ouvrirJour({ entree: e }); }}
                                />
                              </InfoBulle>
                            ))}
                            {evtsG.length > 0 && (vue === "mois" ? (
                              <span className="truncate text-[10px] text-muted-foreground">{evtsG.length} évén. Google</span>
                            ) : (
                              evtsG.slice(0, 4).map((e) => (
                                <span key={e.id} className="truncate text-[11px] text-muted-foreground">
                                  {e.heure ? `${e.heure} ` : ""}{e.titre}
                                </span>
                              ))
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={jourDetail !== null} onOpenChange={(o) => { if (!o) setJourDetail(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="capitalize">
              {jourDetail && new Date(jourDetail + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
            </DialogTitle>
            <DialogDescription>
              {congeDuJour
                ? `${congeDuJour.type === "conges" ? "Congés" : "Indisponible"}${congeDuJour.libelle ? ` · ${congeDuJour.libelle}` : ""}`
                : entreesDuJour.length === 0
                  ? "Aucun créneau planifié."
                  : `${formatJours(entreesDuJour.reduce((s, e) => s + (e.creneau === "jour" ? 1 : 0.5), 0))} consacrés`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {entreesDuJour.map((e) => (
              <div key={e.id} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <CreneauBande
                    creneau={e.creneau}
                    lieu={e.lieu}
                    projet={`${nomProjet(e.projet_id)} · ${libelleCreneau(e.creneau)}`}
                    couleur={couleurProjet(indexProjet.get(e.projet_id) ?? 0)}
                    note={e.note}
                  />
                </div>
                <Button variant="ghost" size="icon" aria-label="Modifier" onClick={() => { setJourDetail(null); ouvrirJour({ entree: e }); }}>
                  <Pencil className="size-4" />
                </Button>
              </div>
            ))}
            {jourDetail && googleDuJour(jourDetail).length > 0 && (
              <div className="flex flex-col gap-1 border-t border-border pt-3">
                <p className="text-xs text-muted-foreground">Événements Google · informatif, ne bloque rien</p>
                {googleDuJour(jourDetail).map((e) => (
                  <p key={e.id} className="text-sm text-muted-foreground">{e.heure ? `${e.heure} · ` : ""}{e.titre}</p>
                ))}
              </div>
            )}
            {congeDuJour && (
              <Button
                variant="outline"
                className="self-start"
                onClick={() => { const c = congeDuJour; setJourDetail(null); ouvrirConges(c); }}
              >
                <Pencil data-icon="inline-start" /> Modifier cette période
              </Button>
            )}
            {!congeDuJour && (
              <Button
                variant="outline"
                className="self-start"
                onClick={() => { const d = jourDetail ?? undefined; setJourDetail(null); ouvrirJour({ date: d }); }}
              >
                <Plus data-icon="inline-start" /> Ajouter un jour
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <JourPanel
        key={`jour-${versionJour}`}
        open={jourPanel !== null}
        onOpenChange={(o) => { if (!o) setJourPanel(null); }}
        projets={projets}
        entrees={jours}
        conges={conges}
        entree={jourPanel?.entree ?? null}
        dateDefaut={jourPanel?.date}
        creneauDefaut={jourPanel?.creneau}
        modeDefaut={jourPanel?.mode}
        projetDefaut={jourPanel?.projetDefaut}
        lignes={lignes}
        googleConnecte={googleConnecte}
        onSaved={() => synchroniser(false)}
      />

      <CongesPanel
        key={`conges-${versionConges}`}
        open={congesOpen}
        onOpenChange={setCongesOpen}
        congeInitial={congeEdition}
        dateDefaut={jourDetail ?? undefined}
        onSaved={() => synchroniser(false)}
      />

      <JoursAPlacerPanel
        open={listeAPlacer}
        onOpenChange={setListeAPlacer}
        projets={projets}
        engagements={engagements}
        lignes={lignes}
        entrees={jours}
        onEditer={(e) => ouvrirEngagement(e)}
        onAjouter={() => ouvrirEngagement(null)}
      />

      <EngagementPanel
        key={`eng-${versionEngagement}`}
        open={engagementPanel !== null}
        onOpenChange={(o) => { if (!o) setEngagementPanel(null); }}
        projets={projets}
        engagements={engagements}
        entrees={jours}
        lignes={lignes}
        engagement={engagementPanel?.engagement ?? null}
        projetDefaut={engagementPanel?.projet}
        onSaved={recharger}
      />

      <PartagePanel open={partageOpen} onOpenChange={setPartageOpen} projets={projets} onSaved={recharger} />
    </>
  );
}
