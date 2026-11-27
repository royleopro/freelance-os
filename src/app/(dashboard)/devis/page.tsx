"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Devis, DevisStatut } from "@/lib/types";
import { computeHeuresParDevis, devisCapacityHeures } from "@/lib/heures-par-devis";
import { formatEuro, formatHeures } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Wallet, Lock, LockOpen } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { Segmented } from "@/components/segmented";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { SidePanel } from "@/components/side-panel";
import { DetailDialog } from "@/components/detail-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DatePicker } from "@/components/date-picker";
import { CreateDevisForm } from "@/components/forms/create-devis-form";
import { GererPaiementsDialog } from "@/components/gerer-paiements-dialog";
import { cn } from "@/lib/utils";

const statutLabel: Record<DevisStatut, string> = {
  en_cours: "En cours",
  signe: "Signé",
  refuse: "Refusé",
};

const statutVariant: Record<DevisStatut, "default" | "secondary" | "outline"> = {
  en_cours: "outline",
  signe: "default",
  refuse: "secondary",
};

interface DevisAvecProjet extends Devis {
  projets: { nom: string } | null;
}

type FilterStatut = "tous" | DevisStatut;
type ViewMode = "tableau" | "cartes";

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function anneeDe(d: DevisAvecProjet) {
  return String(new Date(d.date_signature ?? d.created_at).getFullYear());
}

function pctTone(pct: number) {
  if (pct > 100) return "bg-destructive";
  if (pct >= 80) return "bg-warning";
  return "bg-success";
}

function Mini({ label, value, pct, text, paid }: { label: string; value: React.ReactNode; pct: number; text?: string; paid?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="tabular-nums text-sm">{value}</span>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary" aria-label={text}>
        <div className={cn("h-full rounded-full", paid ? "bg-primary" : pctTone(pct))} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
    </div>
  );
}

export default function DevisPage() {
  const [devisList, setDevisList] = useState<DevisAvecProjet[]>([]);
  const [projets, setProjets] = useState<{ id: string; nom: string }[]>([]);
  const [paiementsParDevis, setPaiementsParDevis] = useState<Record<string, number>>({});
  const [allSessions, setAllSessions] = useState<{ projet_id: string; date: string; duree: number; facturable: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState<FilterStatut>("tous");
  const [filterProjet, setFilterProjet] = useState("tous");
  const [filterAnnee, setFilterAnnee] = useState("tous");
  const [view, setView] = useState<ViewMode>("tableau");

  const [panel, setPanel] = useState<null | "nouveau" | "edit">(null);
  const [editing, setEditing] = useState<DevisAvecProjet | null>(null);
  const [detail, setDetail] = useState<DevisAvecProjet | null>(null);
  const [cloture, setCloture] = useState<DevisAvecProjet | null>(null);
  const [clotureDate, setClotureDate] = useState(todayIso());
  const [deleteTarget, setDeleteTarget] = useState<DevisAvecProjet | null>(null);
  const [paiementsDevis, setPaiementsDevis] = useState<DevisAvecProjet | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      const [devisRes, projetsRes, txRes, sessionsRes] = await Promise.all([
        supabase.from("devis").select("*, projets(nom)").order("created_at", { ascending: false }),
        supabase.from("projets").select("id, nom").order("nom", { ascending: true }),
        supabase.from("transactions_ca").select("devis_id, montant").not("devis_id", "is", null),
        supabase.from("sessions_heures").select("projet_id, date, duree, facturable"),
      ]);
      if (devisRes.error) {
        setError("Impossible de charger les devis.");
        toast.error("Erreur", { description: devisRes.error.message });
        return;
      }
      setDevisList((devisRes.data as DevisAvecProjet[]) ?? []);
      setProjets((projetsRes.data as { id: string; nom: string }[]) ?? []);
      const map: Record<string, number> = {};
      for (const tx of (txRes.data as { devis_id: string; montant: number }[]) ?? []) {
        map[tx.devis_id] = (map[tx.devis_id] ?? 0) + tx.montant;
      }
      setPaiementsParDevis(map);
      setAllSessions((sessionsRes.data as { projet_id: string; date: string; duree: number; facturable: boolean }[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger les devis.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const annees = useMemo(() => {
    const set = new Set(devisList.map(anneeDe));
    return Array.from(set).sort().reverse();
  }, [devisList]);

  const projetOptions = useMemo(() => projets.map((p) => ({ value: p.id, label: p.nom })), [projets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devisList.filter((d) => {
      if (filterStatut !== "tous" && d.statut !== filterStatut) return false;
      if (filterProjet !== "tous" && d.projet_id !== filterProjet) return false;
      if (filterAnnee !== "tous" && anneeDe(d) !== filterAnnee) return false;
      if (q && !`${d.libelle} ${d.projets?.nom ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [devisList, search, filterStatut, filterProjet, filterAnnee]);

  // Heures attribuées par devis (attribution chronologique, logique existante)
  const heuresParDevis = useMemo(() => {
    const byProjet = new Map<string, Devis[]>();
    for (const d of devisList) {
      if (!d.projet_id) continue;
      const list = byProjet.get(d.projet_id) ?? [];
      list.push(d);
      byProjet.set(d.projet_id, list);
    }
    const result: Record<string, number> = {};
    for (const [projetId, devis] of byProjet) {
      Object.assign(result, computeHeuresParDevis(devis, allSessions, projetId));
    }
    return result;
  }, [devisList, allSessions]);

  // KPI (sur la vue filtrée)
  const kpi = useMemo(() => {
    let totalSigne = 0;
    let heuresRestantes = 0;
    let resteAFacturer = 0;
    let enAttente = 0;
    for (const d of filtered) {
      if (d.statut === "signe") {
        totalSigne += d.montant_total;
        resteAFacturer += Math.max(0, d.montant_total - (paiementsParDevis[d.id] ?? 0));
        if (d.statut_heures !== "cloture") {
          heuresRestantes += Math.max(0, devisCapacityHeures(d) - (heuresParDevis[d.id] ?? 0));
        }
      }
      if (d.statut === "en_cours") enAttente += d.montant_total;
    }
    return { totalSigne, heuresRestantes, resteAFacturer, enAttente };
  }, [filtered, paiementsParDevis, heuresParDevis]);

  async function handleDelete() {
    if (!deleteTarget) return;
    const supabase = createClient();
    await supabase.from("transactions_ca").update({ devis_id: null }).eq("devis_id", deleteTarget.id);
    const { error } = await supabase.from("devis").delete().eq("id", deleteTarget.id);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer le devis." });
    else {
      toast.success("Devis supprimé");
      setPanel(null);
      setEditing(null);
      fetchData();
    }
    setDeleteTarget(null);
  }

  async function handleCloturer() {
    if (!cloture) return;
    const { error } = await createClient()
      .from("devis")
      .update({ statut_heures: "cloture", date_cloture: clotureDate })
      .eq("id", cloture.id);
    if (error) toast.error("Erreur", { description: "Impossible de clôturer le devis." });
    else {
      toast.success("Devis clôturé");
      setCloture(null);
      fetchData();
    }
  }

  async function handleRouvrir(d: DevisAvecProjet) {
    const { error } = await createClient()
      .from("devis")
      .update({ statut_heures: "en_cours", date_cloture: null })
      .eq("id", d.id);
    if (error) toast.error("Erreur", { description: "Impossible de rouvrir le devis." });
    else {
      toast.success("Devis rouvert");
      setDetail(null);
      fetchData();
    }
  }

  const hasActiveFilters = filterStatut !== "tous" || filterProjet !== "tous" || filterAnnee !== "tous" || search !== "";

  if (loading) {
    return (
      <>
        <PageHeader title="Devis" actions={[{ label: "Nouveau devis", icon: Plus, onSelect: () => setPanel("nouveau") }]} />
        <LoadingState kpis={4} rows={4} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Devis" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />
      </>
    );
  }

  const paiementsDe = (d: DevisAvecProjet) => paiementsParDevis[d.id] ?? 0;

  return (
    <>
      <PageHeader
        title="Devis"
        actions={[{ label: "Nouveau devis", icon: Plus, onSelect: () => setPanel("nouveau") }]}
      />

      <div className="flex flex-col gap-6">
        <KpiGrid>
          <KpiCard label="Total signé" value={<Amount value={kpi.totalSigne} />} />
          <KpiCard label="Heures restantes" value={formatHeures(kpi.heuresRestantes)} footer={<span>Sur devis signés non clôturés</span>} />
          <KpiCard label="Reste à facturer" value={<Amount value={kpi.resteAFacturer} />} />
          <KpiCard label="En attente de signature" value={<Amount value={kpi.enAttente} />} />
        </KpiGrid>

        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
          <Input
            placeholder="Rechercher un devis ou un projet"
            aria-label="Rechercher un devis"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="md:max-w-xs"
          />
          <div className="grid grid-cols-2 gap-3 md:flex">
            <Select
              value={filterStatut}
              items={[{ value: "tous", label: "Tous les statuts" }, ...(Object.keys(statutLabel) as DevisStatut[]).map((s) => ({ value: s, label: statutLabel[s] }))]}
              onValueChange={(v) => setFilterStatut((v ?? "tous") as FilterStatut)}
            >
              <SelectTrigger aria-label="Statut" className="w-full md:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Tous les statuts</SelectItem>
                {(Object.keys(statutLabel) as DevisStatut[]).map((s) => (
                  <SelectItem key={s} value={s}>{statutLabel[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filterProjet}
              items={[{ value: "tous", label: "Tous les projets" }, ...projetOptions]}
              onValueChange={(v) => setFilterProjet(v ?? "tous")}
            >
              <SelectTrigger aria-label="Projet" className="w-full md:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Tous les projets</SelectItem>
                {projetOptions.map((p) => (
                  <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filterAnnee}
              items={[{ value: "tous", label: "Toutes les années" }, ...annees.map((a) => ({ value: a, label: a }))]}
              onValueChange={(v) => setFilterAnnee(v ?? "tous")}
            >
              <SelectTrigger aria-label="Année" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Toutes les années</SelectItem>
                {annees.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:ml-auto">
            <Segmented
              label="Affichage"
              value={view}
              onChange={setView}
              options={[
                { value: "tableau", label: "Tableau" },
                { value: "cartes", label: "Cartes" },
              ]}
            />
          </div>
        </div>

        {devisList.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Aucun devis"
            description="Créez un premier devis pour suivre les montants et les heures."
            action={<Button onClick={() => setPanel("nouveau")}><Plus /> Nouveau devis</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Aucun devis ne correspond"
            description="Modifiez ou réinitialisez les filtres."
            action={
              hasActiveFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setFilterStatut("tous");
                    setFilterProjet("tous");
                    setFilterAnnee("tous");
                  }}
                >
                  Réinitialiser les filtres
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className={cn(view === "tableau" ? "hidden desk:block" : "hidden")}>
              <div className="overflow-hidden rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Devis</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                      <TableHead className="w-56">Heures</TableHead>
                      <TableHead className="w-56">Paiements</TableHead>
                      <TableHead className="w-24 text-right"><span className="sr-only">Actions</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((d) => {
                      const cap = devisCapacityHeures(d);
                      const attr = heuresParDevis[d.id] ?? 0;
                      const pctH = cap > 0 ? (attr / cap) * 100 : 0;
                      const pctP = d.montant_total > 0 ? (paiementsDe(d) / d.montant_total) * 100 : 0;
                      return (
                        <TableRow key={d.id}>
                          <TableCell>
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate font-medium">{d.libelle}</span>
                              <span className="truncate text-xs text-muted-foreground">{d.projets?.nom ?? "—"}</span>
                            </div>
                          </TableCell>
                          <TableCell><Badge variant={statutVariant[d.statut]}>{statutLabel[d.statut]}</Badge></TableCell>
                          <TableCell className="text-right"><Amount value={d.montant_total} /></TableCell>
                          <TableCell>
                            <Mini label={d.statut_heures === "cloture" ? "Clôturé" : "En cours"} value={`${formatHeures(attr)} / ${formatHeures(cap)}`} pct={pctH} text={`${Math.round(pctH)} %`} />
                          </TableCell>
                          <TableCell>
                            <Mini label="Payé" value={<Amount value={paiementsDe(d)} />} pct={pctP} paid text={`${Math.round(pctP)} %`} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon-sm" aria-label={`Voir ${d.libelle}`} onClick={() => setDetail(d)}><Eye /></Button>
                              <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${d.libelle}`} onClick={() => { setEditing(d); setPanel("edit"); }}><Pencil /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            <ul className={cn("grid grid-cols-1 gap-3 desk:grid-cols-2 xl:grid-cols-3", view === "tableau" && "desk:hidden")}>
              {filtered.map((d) => {
                const cap = devisCapacityHeures(d);
                const attr = heuresParDevis[d.id] ?? 0;
                const pctH = cap > 0 ? (attr / cap) * 100 : 0;
                const pctP = d.montant_total > 0 ? (paiementsDe(d) / d.montant_total) * 100 : 0;
                return (
                  <li key={d.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-heading font-medium">{d.libelle}</p>
                        <p className="truncate text-sm text-muted-foreground">{d.projets?.nom ?? "—"}</p>
                      </div>
                      <Badge variant={statutVariant[d.statut]}>{statutLabel[d.statut]}</Badge>
                    </div>
                    <p className="font-mono text-xl tabular-nums"><Amount value={d.montant_total} /></p>
                    <div className="grid grid-cols-2 gap-3">
                      <Mini label="Heures" value={`${formatHeures(attr)} / ${formatHeures(cap)}`} pct={pctH} />
                      <Mini label="Paiements" value={<Amount value={paiementsDe(d)} />} pct={pctP} paid />
                    </div>
                    <div className="flex justify-end gap-2 border-t border-border pt-3">
                      <Button variant="secondary" size="sm" onClick={() => setDetail(d)}><Eye /> Détail</Button>
                      <Button variant="ghost" size="sm" aria-label={`Modifier ${d.libelle}`} onClick={() => { setEditing(d); setPanel("edit"); }}><Pencil /></Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <SidePanel open={panel === "nouveau"} onOpenChange={(o) => setPanel(o ? "nouveau" : null)} title="Nouveau devis">
        <CreateDevisForm
          projets={projets}
          onSaved={() => {
            setPanel(null);
            fetchData();
          }}
        />
      </SidePanel>

      <SidePanel
        open={panel === "edit"}
        onOpenChange={(o) => {
          if (!o) {
            setPanel(null);
            setEditing(null);
          }
        }}
        title="Modifier le devis"
      >
        {editing && (
          <CreateDevisForm
            projets={projets}
            devis={editing}
            onDelete={() => setDeleteTarget(editing)}
            onSaved={() => {
              setPanel(null);
              setEditing(null);
              fetchData();
            }}
          />
        )}
      </SidePanel>

      <DetailDialog
        open={detail !== null}
        onOpenChange={(o) => {
          if (!o) setDetail(null);
        }}
        title={detail?.libelle ?? ""}
        description={detail?.projets?.nom ?? undefined}
        footer={
          detail && (
            <div className="flex w-full flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setPaiementsDevis(detail)}><Wallet /> Paiements</Button>
              {detail.statut_heures === "cloture" ? (
                <Button variant="secondary" onClick={() => handleRouvrir(detail)}><LockOpen /> Rouvrir</Button>
              ) : (
                <Button variant="secondary" onClick={() => { setCloture(detail); setClotureDate(todayIso()); }}><Lock /> Clôturer</Button>
              )}
            </div>
          )
        }
      >
        {detail && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <dt className="text-muted-foreground">Statut</dt>
            <dd>{statutLabel[detail.statut]}</dd>
            <dt className="text-muted-foreground">Montant</dt>
            <dd className="tabular-nums"><Amount value={detail.montant_total} /></dd>
            <dt className="text-muted-foreground">Jours signés</dt>
            <dd className="tabular-nums">{detail.jours_signes ?? 0} j · base {detail.base_journee ?? 7} h</dd>
            <dt className="text-muted-foreground">Heures</dt>
            <dd className="tabular-nums">{formatHeures(heuresParDevis[detail.id] ?? 0)} / {formatHeures(devisCapacityHeures(detail))}</dd>
            <dt className="text-muted-foreground">Payé</dt>
            <dd className="tabular-nums"><Amount value={paiementsDe(detail)} /></dd>
            <dt className="text-muted-foreground">Reste à facturer</dt>
            <dd className="tabular-nums"><Amount value={Math.max(0, detail.montant_total - paiementsDe(detail))} /></dd>
            <dt className="text-muted-foreground">Signature</dt>
            <dd>{detail.date_signature ? new Date(detail.date_signature).toLocaleDateString("fr-FR") : "—"}</dd>
            <dt className="text-muted-foreground">Clôture</dt>
            <dd>{detail.date_cloture ? new Date(detail.date_cloture).toLocaleDateString("fr-FR") : "—"}</dd>
          </dl>
        )}
      </DetailDialog>

      <DetailDialog
        open={cloture !== null}
        onOpenChange={(o) => {
          if (!o) setCloture(null);
        }}
        title="Clôturer les heures"
        description="Les heures ne seront plus attribuées à ce devis après cette date."
        footer={
          <Button onClick={handleCloturer} disabled={!clotureDate}>Clôturer le devis</Button>
        }
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Date de clôture</span>
          <DatePicker value={clotureDate} onChange={setClotureDate} />
        </div>
      </DetailDialog>

      {paiementsDevis && (
        <GererPaiementsDialog
          devisId={paiementsDevis.id}
          devisLibelle={paiementsDevis.libelle}
          projetId={paiementsDevis.projet_id ?? ""}
          open={!!paiementsDevis}
          onOpenChange={(o) => {
            if (!o) setPaiementsDevis(null);
          }}
          onChanged={fetchData}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title="Supprimer ce devis ?"
        description="Le devis sera supprimé. Ses paiements restent enregistrés, mais ne seront plus rattachés à ce devis."
        confirmLabel="Supprimer"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
