"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Projet, ProjetType, SessionHeureAvecProjet } from "@/lib/types";
import { getEtiquette, ETIQUETTES } from "@/lib/etiquettes";
import { formatHeures } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { SidePanel } from "@/components/side-panel";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AddHeuresForm } from "@/components/forms/add-heures-form";
import { cn } from "@/lib/utils";

const SESSIONS_PAGE_SIZE = 200;

const typeLabel: Record<ProjetType, string> = { client: "Client", interne: "Interne", prospect: "Prospect" };
const typeColor: Record<ProjetType, string> = {
  client: "var(--chart-1)",
  interne: "var(--chart-3)",
  prospect: "var(--chart-4)",
};

type PeriodeFilter = "mois_en_cours" | "mois_precedent" | "annee_en_cours" | "tout";
type FacturableFilter = "tous" | "facturable" | "non_facturable";

const periodeLabel: Record<PeriodeFilter, string> = {
  mois_en_cours: "Mois en cours",
  mois_precedent: "Mois précédent",
  annee_en_cours: "Année en cours",
  tout: "Tout",
};

function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  date.setDate(date.getDate() - day + (day === 0 ? -6 : 1));
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatWeekLabel(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  return `${monday.toLocaleDateString("fr-FR", opts)} — ${sunday.toLocaleDateString("fr-FR", opts)}`;
}

function formatDayLabel(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
}

function todayStr(): string {
  return new Date().toISOString().split("T")[0];
}

interface WeekGroup {
  weekKey: string;
  label: string;
  sessions: SessionHeureAvecProjet[];
  total: number;
}

function groupByWeek(sessions: SessionHeureAvecProjet[]): WeekGroup[] {
  const map = new Map<string, WeekGroup>();
  for (const s of sessions) {
    const monday = getMonday(new Date(s.date));
    const key = monday.toISOString().split("T")[0];
    if (!map.has(key)) map.set(key, { weekKey: key, label: formatWeekLabel(monday), sessions: [], total: 0 });
    const group = map.get(key)!;
    group.sessions.push(s);
    group.total += s.duree;
  }
  return Array.from(map.values()).sort((a, b) => b.weekKey.localeCompare(a.weekKey));
}

export default function HeuresPage() {
  const [projets, setProjets] = useState<Projet[]>([]);
  const [sessions, setSessions] = useState<SessionHeureAvecProjet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [filterProjet, setFilterProjet] = useState("tous");
  const [filterEtiquette, setFilterEtiquette] = useState("tous");
  const [filterFacturable, setFilterFacturable] = useState<FacturableFilter>("tous");
  const [filterPeriode, setFilterPeriode] = useState<PeriodeFilter>("tout");

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const [panel, setPanel] = useState<null | "ajout" | "edit">(null);
  const [editing, setEditing] = useState<SessionHeureAvecProjet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SessionHeureAvecProjet | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      const [projetsRes, sessionsRes] = await Promise.all([
        supabase.from("projets").select("*").order("nom", { ascending: true }),
        supabase
          .from("sessions_heures")
          .select("*, projets(nom, type)")
          .order("date", { ascending: false })
          .range(0, SESSIONS_PAGE_SIZE - 1),
      ]);
      const firstError = projetsRes.error || sessionsRes.error;
      if (firstError) {
        setError("Impossible de charger les sessions.");
        toast.error("Erreur de chargement", { description: firstError.message });
        return;
      }
      setProjets((projetsRes.data as Projet[]) ?? []);
      const data = (sessionsRes.data as SessionHeureAvecProjet[]) ?? [];
      setSessions(data);
      setHasMore(data.length === SESSIONS_PAGE_SIZE);
      setError(null);
    } catch {
      setError("Impossible de charger les sessions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function loadMore() {
    setLoadingMore(true);
    const from = sessions.length;
    const { data, error } = await createClient()
      .from("sessions_heures")
      .select("*, projets(nom, type)")
      .order("date", { ascending: false })
      .range(from, from + SESSIONS_PAGE_SIZE - 1);
    if (error) toast.error("Erreur", { description: "Impossible de charger plus de sessions." });
    else {
      const newData = (data as SessionHeureAvecProjet[]) ?? [];
      setSessions((prev) => [...prev, ...newData]);
      setHasMore(newData.length === SESSIONS_PAGE_SIZE);
    }
    setLoadingMore(false);
  }

  const filteredSessions = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    return sessions.filter((s) => {
      if (filterProjet !== "tous" && s.projet_id !== filterProjet) return false;
      if (filterEtiquette !== "tous" && s.etiquette !== filterEtiquette) return false;
      if (filterFacturable === "facturable" && !s.facturable) return false;
      if (filterFacturable === "non_facturable" && s.facturable) return false;
      if (filterPeriode !== "tout") {
        const d = new Date(s.date);
        if (filterPeriode === "mois_en_cours" && (d.getMonth() !== currentMonth || d.getFullYear() !== currentYear)) return false;
        if (filterPeriode === "mois_precedent") {
          const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
          const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
          if (d.getMonth() !== prevMonth || d.getFullYear() !== prevYear) return false;
        }
        if (filterPeriode === "annee_en_cours" && d.getFullYear() !== currentYear) return false;
      }
      return true;
    });
  }, [sessions, filterProjet, filterEtiquette, filterFacturable, filterPeriode]);

  // Sélection effacée quand les filtres changent
  useEffect(() => {
    setSelectedIds(new Set());
  }, [filterProjet, filterEtiquette, filterFacturable, filterPeriode]);

  const projetOptions = useMemo(
    () => projets.map((p) => ({ id: p.id, nom: p.nom })),
    [projets]
  );

  // KPI (sur la vue filtrée)
  const kpi = useMemo(() => {
    const total = filteredSessions.reduce((s, x) => s + x.duree, 0);
    const facturable = filteredSessions.filter((s) => s.facturable).reduce((s, x) => s + x.duree, 0);
    const jours = new Set(filteredSessions.map((s) => s.date)).size;
    const semaines = new Set(filteredSessions.map((s) => getMonday(new Date(s.date)).toISOString())).size;
    return {
      total,
      facturable,
      partFacturable: total > 0 ? Math.round((facturable / total) * 100) : 0,
      jours,
      rythme: semaines > 0 ? total / semaines : 0,
    };
  }, [filteredSessions]);

  // Graphiques
  const heuresParSemaine = useMemo(() => {
    return groupByWeek(filteredSessions)
      .slice(0, 12)
      .reverse()
      .map((w) => {
        const facturable = w.sessions.filter((s) => s.facturable).reduce((sum, s) => sum + s.duree, 0);
        const interne = w.total - facturable;
        return {
          name: w.label.split(" — ")[0],
          facturable: Math.round(facturable * 10) / 10,
          interne: Math.round(interne * 10) / 10,
        };
      });
  }, [filteredSessions]);
  const moyenneHebdo = heuresParSemaine.length > 0
    ? heuresParSemaine.reduce((sum, w) => sum + w.facturable + w.interne, 0) / heuresParSemaine.length
    : 0;

  const heuresParProjetCarte = useMemo(() => {
    const map = new Map<string, { nom: string; heures: number }>();
    for (const s of filteredSessions) {
      const cur = map.get(s.projet_id) ?? { nom: s.projets?.nom ?? "Inconnu", heures: 0 };
      cur.heures += s.duree;
      map.set(s.projet_id, cur);
    }
    return [...map.values()].sort((a, b) => b.heures - a.heures);
  }, [filteredSessions]);

  const weeks = useMemo(() => groupByWeek(filteredSessions), [filteredSessions]);

  const allVisibleSelected = filteredSessions.length > 0 && filteredSessions.every((s) => selectedIds.has(s.id));

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds(allVisibleSelected ? new Set() : new Set(filteredSessions.map((s) => s.id)));
  }

  async function bulkSetFacturable(facturable: boolean) {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkUpdating(true);
    const { error } = await createClient().from("sessions_heures").update({ facturable }).in("id", ids);
    if (error) toast.error("Erreur", { description: "Impossible de mettre à jour les sessions." });
    else {
      toast.success(`${ids.length} session${ids.length > 1 ? "s" : ""} ${facturable ? "marquée(s) facturable(s)" : "marquée(s) non facturable(s)"}`);
      setSelectedIds(new Set());
      fetchData();
    }
    setBulkUpdating(false);
  }

  async function handleDeleteSession() {
    if (!deleteTarget) return;
    const { error } = await createClient().from("sessions_heures").delete().eq("id", deleteTarget.id);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer la session." });
    else {
      toast.success("Session supprimée");
      setPanel(null);
      setEditing(null);
      fetchData();
    }
    setDeleteTarget(null);
  }

  const hasActiveFilters = filterProjet !== "tous" || filterEtiquette !== "tous" || filterFacturable !== "tous" || filterPeriode !== "tout";

  const filters = (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      <Select value={filterPeriode} items={(Object.keys(periodeLabel) as PeriodeFilter[]).map((p) => ({ value: p, label: periodeLabel[p] }))} onValueChange={(v) => setFilterPeriode((v ?? "tout") as PeriodeFilter)}>
        <SelectTrigger aria-label="Période" className="w-full md:w-44"><SelectValue /></SelectTrigger>
        <SelectContent>
          {(Object.keys(periodeLabel) as PeriodeFilter[]).map((p) => (
            <SelectItem key={p} value={p}>{periodeLabel[p]}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="grid grid-cols-2 gap-3 md:flex">
        <Select value={filterProjet} items={[{ value: "tous", label: "Tous les projets" }, ...projetOptions.map((p) => ({ value: p.id, label: p.nom }))]} onValueChange={(v) => setFilterProjet(v ?? "tous")}>
          <SelectTrigger aria-label="Projet" className="w-full md:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="tous">Tous les projets</SelectItem>
            {projetOptions.map((p) => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterEtiquette} items={[{ value: "tous", label: "Toutes les étiquettes" }, ...ETIQUETTES.map((e) => ({ value: e, label: getEtiquette(e).label }))]} onValueChange={(v) => setFilterEtiquette(v ?? "tous")}>
          <SelectTrigger aria-label="Étiquette" className="w-full md:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="tous">Toutes les étiquettes</SelectItem>
            {ETIQUETTES.map((e) => <SelectItem key={e} value={e}>{getEtiquette(e).label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Select value={filterFacturable} items={[{ value: "tous", label: "Facturable : tous" }, { value: "facturable", label: "Facturable" }, { value: "non_facturable", label: "Non facturable" }]} onValueChange={(v) => setFilterFacturable((v ?? "tous") as FacturableFilter)}>
        <SelectTrigger aria-label="Facturable" className="w-full md:w-44"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="tous">Facturable : tous</SelectItem>
          <SelectItem value="facturable">Facturable</SelectItem>
          <SelectItem value="non_facturable">Non facturable</SelectItem>
        </SelectContent>
      </Select>
      {hasActiveFilters && (
        <Button
          variant="ghost"
          onClick={() => {
            setFilterProjet("tous");
            setFilterEtiquette("tous");
            setFilterFacturable("tous");
            setFilterPeriode("tout");
          }}
        >
          Réinitialiser
        </Button>
      )}
    </div>
  );

  if (loading) {
    return (
      <>
        <PageHeader title="Heures" actions={[{ label: "Ajouter des heures", icon: Clock, onSelect: () => setPanel("ajout") }]} />
        <LoadingState kpis={4} rows={4} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Heures" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Heures"
        actions={[{ label: "Ajouter des heures", icon: Clock, onSelect: () => setPanel("ajout") }]}
      />

      <div className="flex flex-col gap-6">
        <KpiGrid>
          <KpiCard label="Heures" value={<span>{formatHeures(kpi.total)}</span>} footer={<span>{filteredSessions.length} session{filteredSessions.length > 1 ? "s" : ""}</span>} />
          <KpiCard label="Part facturable" value={<span>{kpi.partFacturable} <small className="font-sans text-base text-muted-foreground">%</small></span>} footer={<span>{formatHeures(kpi.facturable)} facturables · {formatHeures(kpi.total - kpi.facturable)} internes</span>} />
          <KpiCard label="Jours travaillés" value={<span>{kpi.jours} <small className="font-sans text-base text-muted-foreground">j</small></span>} footer={<span>Jours avec au moins une session</span>} />
          <KpiCard label="Rythme" value={<span>{formatHeures(kpi.rythme)} <small className="font-sans text-base text-muted-foreground">/ jour</small></span>} footer={<span>Moyenne sur les jours travaillés</span>} />
        </KpiGrid>

        {filters}

        {sessions.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="Aucune session sur cette période"
            description="Ajoute des heures passées sur un projet, ou change la période affichée."
            action={<Button onClick={() => setPanel("ajout")}><Plus /> Ajouter des heures</Button>}
          />
        ) : (
          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Heures par semaine</CardTitle>
                <CardDescription>12 dernières semaines de la sélection</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {heuresParSemaine.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune session sur cette période.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={heuresParSemaine}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: "var(--secondary)" }}
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }}
                        formatter={(value) => formatHeures(Number(value))}
                      />
                      <Bar dataKey="facturable" name="Facturable" stackId="h" fill="var(--chart-1)" />
                      <Bar dataKey="interne" name="Interne" stackId="h" fill="var(--muted-foreground)" radius={3} />
                      <ReferenceLine y={moyenneHebdo} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Heures par projet</CardTitle>
                <CardDescription>Par projet et par étiquette</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {heuresParProjetCarte.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune donnée.</p>
                ) : (
                  <ul className="flex flex-col gap-3 text-sm">
                    {heuresParProjetCarte.slice(0, 8).map((p) => (
                      <li key={p.nom} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{p.nom}</span>
                          <span className="tabular-nums text-muted-foreground">{formatHeures(p.heures)}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${(p.heures / (heuresParProjetCarte[0]?.heures || 1)) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Historique</CardTitle>
            <CardDescription>
              {filteredSessions.length} session{filteredSessions.length > 1 ? "s" : ""} · par semaine
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {selectedIds.size > 0 && (
              <div className="sticky top-24 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-popover p-3 shadow-md">
                <span className="text-sm">{selectedIds.size} sélectionnée{selectedIds.size > 1 ? "s" : ""}</span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={bulkUpdating} onClick={() => bulkSetFacturable(true)}>Facturable</Button>
                  <Button variant="secondary" size="sm" disabled={bulkUpdating} onClick={() => bulkSetFacturable(false)}>Non facturable</Button>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>Annuler</Button>
                </div>
              </div>
            )}

            {filteredSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune session ne correspond aux filtres.</p>
            ) : (
              <>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input type="checkbox" className="size-4 accent-primary" checked={allVisibleSelected} onChange={toggleSelectAll} />
                  Tout sélectionner
                </label>
                {weeks.map((week) => (
                  <section key={week.weekKey} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-heading text-sm font-medium">{week.label}</h3>
                      <span className="tabular-nums text-sm text-muted-foreground">{formatHeures(week.total)}</span>
                    </div>
                    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                      {week.sessions.map((s) => {
                        const cfg = getEtiquette(s.etiquette);
                        return (
                          <li key={s.id} className={cn("flex items-center gap-3 p-3 text-sm", selectedIds.has(s.id) && "bg-secondary/50")}>
                            <input
                              type="checkbox"
                              className="size-4 shrink-0 accent-primary"
                              aria-label={`Sélectionner la session du ${formatDayLabel(s.date)}`}
                              checked={selectedIds.has(s.id)}
                              onChange={() => toggleSelect(s.id)}
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="truncate">
                                <Link href={`/projets/${s.projet_id}`} className="font-medium hover:underline">{s.projets?.nom ?? "—"}</Link>
                              </span>
                              <span className="truncate text-xs text-muted-foreground">
                                {new Date(s.date + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} · {cfg.label}
                              </span>
                            </div>
                            <Badge variant="secondary" className="hidden sm:inline-flex">{cfg.label}</Badge>
                            <span className={cn("hidden w-20 text-right text-xs sm:inline", s.facturable ? "text-success" : "text-muted-foreground")}>{s.facturable ? "Facturable" : "Interne"}</span>
                            <span className="tabular-nums font-medium">{formatHeures(s.duree)}</span>
                            <Button variant="ghost" size="icon-sm" aria-label="Modifier la session" onClick={() => { setEditing(s); setPanel("edit"); }}>
                              <Pencil />
                            </Button>
                            <Button variant="ghost" size="icon-sm" aria-label="Supprimer la session" onClick={() => setDeleteTarget(s)}>
                              <Trash2 />
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </>
            )}

            {hasMore && (
              <div className="flex justify-center">
                <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Chargement…" : "Voir les semaines précédentes"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <SidePanel open={panel === "ajout"} onOpenChange={(o) => setPanel(o ? "ajout" : null)} title="Ajouter des heures">
        <AddHeuresForm
          projets={projetOptions}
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
        title="Modifier une session"
      >
        {editing && (
          <AddHeuresForm
            projets={projetOptions}
            session={{
              id: editing.id,
              projet_id: editing.projet_id,
              date: editing.date,
              duree: editing.duree,
              etiquette: editing.etiquette,
              facturable: editing.facturable,
            }}
            onDelete={() => setDeleteTarget(editing)}
            onSaved={() => {
              setPanel(null);
              setEditing(null);
              fetchData();
            }}
          />
        )}
      </SidePanel>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title="Supprimer cette session ?"
        description="La session d'heures sera supprimée. Cette action est irréversible."
        confirmLabel="Supprimer"
        destructive
        onConfirm={handleDeleteSession}
      />
    </>
  );
}
