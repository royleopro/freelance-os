"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Projet, ProjetStatut, ProjetType, SessionHeure, TransactionCA, Devis } from "@/lib/types";
import { getEtiquette } from "@/lib/etiquettes";
import { computeHeuresParDevis, devisCapacityHeures } from "@/lib/heures-par-devis";
import { formatEuro, formatHeures } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, ChevronDown, Clock, FileText, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { ErrorState } from "@/components/states";
import { SidePanel } from "@/components/side-panel";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AddHeuresForm } from "@/components/forms/add-heures-form";
import { NouveauPaiementDialog } from "./nouveau-paiement-dialog";
import { DevisDialog } from "./devis-dialog";
import { ProjetDialog } from "../projet-dialog";
import { GererPaiementsDialog } from "@/components/gerer-paiements-dialog";
import { cn } from "@/lib/utils";

const typeLabel: Record<ProjetType, string> = {
  client: "Client",
  interne: "Interne",
  prospect: "Prospect",
};

const statutLabel: Record<ProjetStatut, string> = {
  en_cours: "En cours",
  cloture: "Clôturé",
  pas_signe: "Pas signé",
  prospection: "Prospection",
};

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Couleur de la barre d'heures : vert sous 80 %, ambre entre 80 et 100 %, rouge au-delà. */
function progressTone(pct: number) {
  if (pct > 100) return { bar: "bg-destructive", text: "text-destructive" };
  if (pct >= 80) return { bar: "bg-warning", text: "text-warning" };
  return { bar: "bg-success", text: "text-success" };
}

function paiementLabel(totalPaye: number, totalCA: number) {
  if (totalCA <= 0) return "—";
  if (totalPaye >= totalCA) return "Payé";
  if (totalPaye > 0) return "En partie";
  return "En attente";
}

export default function ProjetDetailPage() {
  const params = useParams<{ id: string }>();
  const [projet, setProjet] = useState<Projet | null>(null);
  const [sessions, setSessions] = useState<SessionHeure[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [devisList, setDevisList] = useState<Devis[]>([]);
  const [unlinkedQontoDevis, setUnlinkedQontoDevis] = useState<Devis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [panel, setPanel] = useState<null | "heures">(null);
  const [devisDialogOpen, setDevisDialogOpen] = useState(false);
  const [editingDevis, setEditingDevis] = useState<Devis | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [paiementDialogOpen, setPaiementDialogOpen] = useState(false);
  const [paiementDevisId, setPaiementDevisId] = useState<string | null>(null);
  const [paiementsDevis, setPaiementsDevis] = useState<Devis | null>(null);
  const [openDevisId, setOpenDevisId] = useState<string | null>(null);

  const [confirm, setConfirm] = useState<null | { title: string; description: string; run: () => void }>(null);

  const [descriptionValue, setDescriptionValue] = useState("");
  const [editingDescription, setEditingDescription] = useState(false);
  const [savingDescription, setSavingDescription] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      const [projetRes, sessionsRes, transactionsRes, devisRes, qontoDevisRes] = await Promise.all([
        supabase.from("projets_with_ca").select("*").eq("id", params.id).single(),
        supabase
          .from("sessions_heures")
          .select("*", { count: "exact" })
          .eq("projet_id", params.id)
          .order("date", { ascending: false })
          .limit(5000),
        supabase.from("transactions_ca").select("*").eq("projet_id", params.id).order("date", { ascending: false }),
        supabase.from("devis").select("*").eq("projet_id", params.id).order("created_at", { ascending: false }),
        supabase
          .from("devis")
          .select("*")
          .eq("source", "qonto")
          .is("projet_id", null)
          .order("created_at", { ascending: false }),
      ]);
      if (projetRes.error && projetRes.error.code !== "PGRST116") {
        setError("Impossible de charger le projet.");
        toast.error("Erreur de chargement", { description: projetRes.error.message });
        return;
      }
      setProjet(projetRes.data as Projet | null);
      setSessions((sessionsRes.data as SessionHeure[]) ?? []);
      setTransactions((transactionsRes.data as TransactionCA[]) ?? []);
      setDevisList((devisRes.data as Devis[]) ?? []);
      setUnlinkedQontoDevis((qontoDevisRes.data as Devis[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger le projet.");
      toast.error("Erreur réseau", { description: "Vérifiez votre connexion internet." });
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (projet) setDescriptionValue(projet.description ?? "");
  }, [projet]);

  async function handleDeleteTransaction(id: string) {
    const { error } = await createClient().from("transactions_ca").delete().eq("id", id);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer le paiement." });
    else {
      toast.success("Paiement supprimé");
      fetchData();
    }
  }

  async function handleDeleteDevis(id: string) {
    const { error } = await createClient().from("devis").delete().eq("id", id);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer le devis." });
    else {
      toast.success("Devis supprimé");
      fetchData();
    }
  }

  async function handleCloturerDevis(id: string) {
    const { error } = await createClient()
      .from("devis")
      .update({ statut_heures: "cloture", date_cloture: new Date().toISOString().split("T")[0] })
      .eq("id", id);
    if (error) toast.error("Erreur", { description: "Impossible de clôturer le devis." });
    else {
      toast.success("Devis clôturé");
      fetchData();
    }
  }

  async function handleReouvrirDevis(id: string) {
    const { error } = await createClient()
      .from("devis")
      .update({ statut_heures: "en_cours", date_cloture: null })
      .eq("id", id);
    if (error) toast.error("Erreur", { description: "Impossible de rouvrir le devis." });
    else {
      toast.success("Devis rouvert");
      fetchData();
    }
  }

  async function handleLinkQontoDevis(devisId: string) {
    const { error } = await createClient().from("devis").update({ projet_id: params.id }).eq("id", devisId);
    if (error) toast.error("Erreur", { description: "Impossible de lier le devis." });
    else {
      toast.success("Devis lié au projet");
      fetchData();
    }
  }

  async function handleDeleteSession(id: string) {
    const { error } = await createClient().from("sessions_heures").delete().eq("id", id);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer la session." });
    else {
      toast.success("Session supprimée");
      fetchData();
    }
  }

  async function saveDescription() {
    setSavingDescription(true);
    const { error } = await createClient()
      .from("projets")
      .update({ description: descriptionValue || null })
      .eq("id", params.id);
    setSavingDescription(false);
    if (error) toast.error("Erreur", { description: "Impossible de sauvegarder la description." });
    else {
      toast.success("Description sauvegardée");
      setEditingDescription(false);
      fetchData();
    }
  }

  // ───── Calculs (inchangés) ─────
  const totalHeures = sessions.reduce((sum, s) => sum + s.duree, 0);
  const heuresFacturables = sessions.filter((s) => s.facturable).reduce((sum, s) => sum + s.duree, 0);
  const totalPaye = projet?.montant_paye ?? 0;
  const totalCA = projet?.montant_total ?? 0;
  const resteAFacturer = Math.max(0, totalCA - totalPaye);

  const totalHeuresSignees = devisList
    .filter((d) => d.statut === "signe")
    .reduce((sum, d) => sum + devisCapacityHeures(d), 0);
  const pctAvancement = totalHeuresSignees > 0 ? (heuresFacturables / totalHeuresSignees) * 100 : 0;

  const topEtiquettes = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) map.set(s.etiquette, (map.get(s.etiquette) ?? 0) + s.duree);
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([etiquette, duree]) => ({ etiquette, duree, config: getEtiquette(etiquette) }));
  }, [sessions]);

  const heuresAttribueesParDevis = computeHeuresParDevis(
    devisList,
    sessions.map((s) => ({ date: s.date, duree: s.duree, facturable: s.facturable, projet_id: params.id })),
    params.id
  );

  const sessionOptions = useMemo(
    () => (projet ? [{ id: projet.id, nom: projet.nom }] : []),
    [projet]
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />;
  }

  if (!projet) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Link href="/projets" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Projets
        </Link>
        <p className="text-muted-foreground">Ce projet n&apos;existe pas ou a été supprimé.</p>
      </div>
    );
  }

  const isInterne = projet.type === "interne";

  return (
    <>
      <PageHeader
        title={projet.nom}
        actions={[
          { label: "Ajouter des heures", icon: Clock, onSelect: () => setPanel("heures") },
          {
            label: "Nouveau devis",
            icon: FileText,
            onSelect: () => setDevisDialogOpen(true),
          },
          { label: "Modifier le projet", icon: Plus, onSelect: () => setEditDialogOpen(true) },
        ]}
      />

      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/projets" className="inline-flex items-center gap-1.5 hover:text-foreground">
            <ArrowLeft className="size-4" /> Projets
          </Link>
          <span aria-hidden>·</span>
          <span>{projet.client}</span>
          <Badge variant="secondary">{typeLabel[projet.type]}</Badge>
          <Badge variant="outline">{statutLabel[projet.statut]}</Badge>
        </div>

        <KpiGrid>
          <KpiCard
            label="CA total"
            value={<Amount value={totalCA} />}
            footer={
              <span>
                Signé : <Amount value={projet.montant_signe ?? 0} />
              </span>
            }
          />
          <KpiCard
            label="Reste à facturer"
            value={<Amount value={resteAFacturer} />}
            footer={
              isInterne ? (
                <span>Projet interne, non facturé</span>
              ) : (
                <span>
                  Payé : <Amount value={totalPaye} /> · {paiementLabel(totalPaye, totalCA)}
                </span>
              )
            }
          />
          <KpiCard
            label="Heures"
            value={formatHeures(totalHeures)}
            footer={<span>Facturables : {formatHeures(heuresFacturables)}</span>}
          />
          <KpiCard
            label="CA par heure"
            value={
              heuresFacturables > 0 && totalCA > 0 ? (
                <Amount value={totalCA / heuresFacturables} />
              ) : (
                "—"
              )
            }
            footer={<span>{pctAvancement > 0 ? `${Math.round(pctAvancement)} % des heures signées` : "Aucun devis signé"}</span>}
          />
        </KpiGrid>

        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Infos</CardTitle>
              <CardDescription>Le projet et sa description</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                <dt className="text-muted-foreground">Client</dt>
                <dd>{projet.client}</dd>
                <dt className="text-muted-foreground">Type</dt>
                <dd>{typeLabel[projet.type]}</dd>
                <dt className="text-muted-foreground">Début</dt>
                <dd>{formatDate(projet.date_debut)}</dd>
                <dt className="text-muted-foreground">Deadline</dt>
                <dd>{formatDate(projet.deadline)}</dd>
                <dt className="text-muted-foreground">TJM</dt>
                <dd className="tabular-nums">{projet.tjm ? formatEuro(projet.tjm) : "—"}</dd>
              </dl>
              {editingDescription ? (
                <div className="flex flex-col gap-2">
                  <textarea
                    value={descriptionValue}
                    onChange={(e) => setDescriptionValue(e.target.value)}
                    className="min-h-24 rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setEditingDescription(false)}>Annuler</Button>
                    <Button onClick={saveDescription} disabled={savingDescription}>Enregistrer</Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-muted-foreground">{projet.description || "Aucune description."}</p>
                  <Button variant="ghost" size="sm" className="self-start" onClick={() => setEditingDescription(true)}>
                    Modifier la description
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Heures par étiquette</CardTitle>
              <CardDescription>Répartition sur toutes les sessions</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {topEtiquettes.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune heure saisie.</p>
              ) : (
                topEtiquettes.map(({ etiquette, duree, config }) => (
                  <div key={etiquette} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">{config.label}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatHeures(duree)} · {totalHeures > 0 ? Math.round((duree / totalHeures) * 100) : 0} %
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Devis et facturation</CardTitle>
            <CardDescription>
              {devisList.length === 0
                ? "Aucun devis"
                : `${devisList.length} devis · barre d'heures par devis`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {devisList.length === 0 && (
              <p className="text-sm text-muted-foreground">Ce projet n&apos;a pas encore de devis.</p>
            )}
            {devisList.map((d) => {
              const devisTransactions = transactions.filter((t) => t.devis_id === d.id);
              const totalPayeDevis = devisTransactions
                .filter((t) => t.statut === "paye")
                .reduce((sum, t) => sum + t.montant, 0);
              const capacite = devisCapacityHeures(d);
              const attribuees = heuresAttribueesParDevis[d.id] ?? 0;
              const pct = capacite > 0 ? (attribuees / capacite) * 100 : 0;
              const tone = progressTone(pct);
              const closed = d.statut_heures === "cloture";
              const open = openDevisId === d.id;
              return (
                <div key={d.id} className="rounded-xl border border-border">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenDevisId(open ? null : d.id)}
                    className="flex w-full flex-col gap-2 p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rounded-xl"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate font-medium">{d.libelle}</span>
                      <span className="flex shrink-0 items-center gap-2 text-sm">
                        <span className="tabular-nums"><Amount value={d.montant_total} /></span>
                        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{d.statut === "signe" ? "Signé" : d.statut === "refuse" ? "Refusé" : "En cours"}</span>
                      <span>{closed ? "Clôturé" : "Heures en cours"}</span>
                      <span className={cn("tabular-nums", tone.text)}>
                        {formatHeures(attribuees)} / {formatHeures(capacite)}
                      </span>
                      <span>Payé : <Amount value={totalPayeDevis} /></span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary">
                      <div className={cn("h-full rounded-full", tone.bar)} style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </button>

                  {open && (
                    <div className="flex flex-col gap-3 border-t border-border p-4">
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setEditingDevis(d)}>
                          Modifier
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setPaiementDevisId(d.id);
                            setPaiementDialogOpen(true);
                          }}
                        >
                          Ajouter un paiement
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setPaiementsDevis(d)}>
                          Gérer les paiements
                        </Button>
                        {closed ? (
                          <Button variant="secondary" size="sm" onClick={() => handleReouvrirDevis(d.id)}>
                            Rouvrir
                          </Button>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setConfirm({
                                title: "Clôturer ce devis ?",
                                description: "Les heures ne seront plus attribuées à ce devis.",
                                run: () => handleCloturerDevis(d.id),
                              })
                            }
                          >
                            Clôturer
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() =>
                            setConfirm({
                              title: "Supprimer ce devis ?",
                              description: "Le devis sera supprimé. Cette action est irréversible.",
                              run: () => handleDeleteDevis(d.id),
                            })
                          }
                        >
                          <Trash2 /> Supprimer
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {d.jours_signes ?? 0} jours signés · base {d.base_journee ?? 7} h / jour
                      </p>
                      {devisTransactions.length > 0 && (
                        <ul className="flex flex-col gap-2 text-sm">
                          {devisTransactions.map((t) => (
                            <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg bg-secondary/50 px-3 py-2">
                              <span className="text-muted-foreground">
                                {formatDate(t.date_paiement ?? t.date)} · {t.statut === "paye" ? "Payé" : "En attente"}
                              </span>
                              <span className="flex items-center gap-2">
                                <Amount value={t.montant} />
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Supprimer le paiement"
                                  onClick={() =>
                                    setConfirm({
                                      title: "Supprimer ce paiement ?",
                                      description: "Le paiement sera supprimé définitivement.",
                                      run: () => handleDeleteTransaction(t.id),
                                    })
                                  }
                                >
                                  <Trash2 />
                                </Button>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {unlinkedQontoDevis.length > 0 && (
              <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border p-4">
                <p className="text-sm font-medium">Devis Qonto non rattachés</p>
                {unlinkedQontoDevis.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">{d.libelle}</span>
                    <Button variant="secondary" size="sm" onClick={() => handleLinkQontoDevis(d.id)}>
                      Lier à ce projet
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sessions d&apos;heures</CardTitle>
            <CardDescription>{sessions.length} session{sessions.length > 1 ? "s" : ""}</CardDescription>
          </CardHeader>
          <CardContent>
            {sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune session pour ce projet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {sessions.map((s) => {
                  const cfg = getEtiquette(s.etiquette);
                  return (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="tabular-nums">{formatDate(s.date)}</span>
                        <span className="truncate text-muted-foreground">
                          {cfg.label} · {s.facturable ? "Facturable" : "Non facturable"}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="tabular-nums font-medium">{formatHeures(s.duree)}</span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Supprimer la session"
                          onClick={() =>
                            setConfirm({
                              title: "Supprimer cette session ?",
                              description: "La session d'heures sera supprimée.",
                              run: () => handleDeleteSession(s.id),
                            })
                          }
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <SidePanel open={panel === "heures"} onOpenChange={(o) => setPanel(o ? "heures" : null)} title="Ajouter des heures">
        <AddHeuresForm
          projets={sessionOptions}
          defaultProjetId={projet.id}
          onSaved={() => {
            setPanel(null);
            fetchData();
          }}
        />
      </SidePanel>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
        title={confirm?.title ?? ""}
        description={confirm?.description}
        confirmLabel="Confirmer"
        destructive
        onConfirm={() => {
          confirm?.run();
          setConfirm(null);
        }}
      />

      <DevisDialog projetId={projet.id} open={devisDialogOpen} onOpenChange={setDevisDialogOpen} onSaved={fetchData} />
      <DevisDialog
        projetId={projet.id}
        devis={editingDevis}
        open={!!editingDevis}
        onOpenChange={(open) => {
          if (!open) setEditingDevis(null);
        }}
        onSaved={fetchData}
      />
      <NouveauPaiementDialog
        projetId={projet.id}
        devisId={paiementDevisId}
        open={paiementDialogOpen}
        onOpenChange={setPaiementDialogOpen}
        onCreated={fetchData}
      />
      {paiementsDevis && (
        <GererPaiementsDialog
          devisId={paiementsDevis.id}
          devisLibelle={paiementsDevis.libelle}
          projetId={projet.id}
          open={!!paiementsDevis}
          onOpenChange={(open) => {
            if (!open) setPaiementsDevis(null);
          }}
          onChanged={fetchData}
        />
      )}
      <ProjetDialog open={editDialogOpen} onOpenChange={setEditDialogOpen} onSaved={fetchData} projet={projet} />
    </>
  );
}
