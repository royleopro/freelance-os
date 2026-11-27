"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Projet, ProjetStatut, ProjetType, Devis } from "@/lib/types";
import { formatEuro, formatHeures } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Segmented } from "@/components/segmented";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProjetDialog } from "./projet-dialog";
import { cn } from "@/lib/utils";

const statutLabel: Record<ProjetStatut, string> = {
  en_cours: "En cours",
  cloture: "Clôturé",
  pas_signe: "Pas signé",
  prospection: "Prospection",
};

const typeLabel: Record<ProjetType, string> = {
  client: "Client",
  interne: "Interne",
  prospect: "Prospect",
};

type SortField = "nom" | "paye" | "heures" | "tjm" | "rentabilite";
type SortDir = "asc" | "desc";

function rentabiliteValue(montantCA: number, heures: number): number | null {
  return heures > 0 ? montantCA / heures : null;
}

function rentabiliteLabel(montantCA: number, heures: number): string {
  if (heures <= 0) return "—";
  return formatEuro(montantCA / heures) + "/h";
}

type ViewMode = "tableau" | "cartes";
export default function ProjetsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [projets, setProjets] = useState<Projet[]>([]);
  const [heuresParProjet, setHeuresParProjet] = useState<Record<string, number>>({});
  const [tjmParProjet, setTjmParProjet] = useState<Record<string, { valeur: number; libelle: string; montant: number; jours: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters from URL
  const filterType = (searchParams.get("type") ?? "tous") as "tous" | ProjetType;
  const filterStatut = (searchParams.get("statut") ?? "tous") as "tous" | ProjetStatut;
  const searchQuery = searchParams.get("q") ?? "";
  const sortField = (searchParams.get("sort") ?? "nom") as SortField;
  const sortDir = (searchParams.get("dir") ?? "asc") as SortDir;

  function setFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "tous" || value === "" || (key === "sort" && value === "nom") || (key === "dir" && value === "asc")) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "/projets", { scroll: false });
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setFilter("dir", sortDir === "asc" ? "desc" : "asc");
    } else {
      const params = new URLSearchParams(searchParams.toString());
      params.set("sort", field);
      params.set("dir", "desc");
      router.replace(`?${params.toString()}`, { scroll: false });
    }
  }

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProjet, setEditingProjet] = useState<Projet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Projet | null>(null);

  const fetchProjets = useCallback(async () => {
    try {
      const supabase = createClient();

      type SessionRow = { projet_id: string; duree: number };
      async function fetchAllSessionRows() {
        const all: SessionRow[] = [];
        const PAGE_SIZE = 1000;
        let from = 0;
        let hasMore = true;
        while (hasMore) {
          const { data, error } = await supabase
            .from("sessions_heures")
            .select("projet_id, duree")
            .range(from, from + PAGE_SIZE - 1);
          if (error) return { data: null, error };
          all.push(...((data as SessionRow[]) ?? []));
          hasMore = (data?.length ?? 0) === PAGE_SIZE;
          from += PAGE_SIZE;
        }
        return { data: all, error: null };
      }

      const [projetsRes, sessionsRes, devisRes] = await Promise.all([
        supabase
          .from("projets_with_ca")
          .select("*")
          .order("created_at", { ascending: false }),
        fetchAllSessionRows(),
        supabase
          .from("devis")
          .select("projet_id, montant_total, jours_signes, libelle, date_signature, created_at")
          .eq("statut", "signe")
          .gt("jours_signes", 0),
      ]);
      if (projetsRes.error) {
        setError("Impossible de charger les projets.");
        toast.error("Erreur de chargement", { description: projetsRes.error.message });
        return;
      }
      setProjets((projetsRes.data as Projet[]) ?? []);

      const map: Record<string, number> = {};
      for (const s of sessionsRes.data ?? []) {
        map[s.projet_id] = (map[s.projet_id] ?? 0) + s.duree;
      }
      setHeuresParProjet(map);

      // Dernier devis signé par projet → TJM
      const tjmMap: Record<string, { valeur: number; libelle: string; montant: number; jours: number }> = {};
      const devisSorted = ((devisRes.data as Devis[]) ?? []).sort((a, b) => {
        const da = a.date_signature ?? a.created_at;
        const db = b.date_signature ?? b.created_at;
        return db.localeCompare(da);
      });
      for (const d of devisSorted) {
        if (d.projet_id && !tjmMap[d.projet_id]) {
          tjmMap[d.projet_id] = {
            valeur: Math.round(d.montant_total / d.jours_signes),
            libelle: d.libelle,
            montant: d.montant_total,
            jours: d.jours_signes,
          };
        }
      }
      setTjmParProjet(tjmMap);
      setError(null);
    } catch {
      setError("Impossible de charger les projets.");
      toast.error("Erreur reseau", { description: "Verifiez votre connexion internet." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjets();
  }, [fetchProjets]);

  // --- Filtered + sorted ---
  const filteredProjets = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const list = projets.filter((p) => {
      if (filterType !== "tous" && p.type !== filterType) return false;
      if (filterStatut !== "tous" && p.statut !== filterStatut) return false;
      if (q && !p.nom.toLowerCase().includes(q) && !(p.client ?? "").toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "nom":
          cmp = a.nom.localeCompare(b.nom);
          break;
        case "paye":
          cmp = a.montant_paye - b.montant_paye;
          break;
        case "heures":
          cmp = (heuresParProjet[a.id] ?? 0) - (heuresParProjet[b.id] ?? 0);
          break;
        case "tjm": {
          const ta = tjmParProjet[a.id]?.valeur ?? -Infinity;
          const tb = tjmParProjet[b.id]?.valeur ?? -Infinity;
          cmp = ta - tb;
          break;
        }
        case "rentabilite": {
          const ra = rentabiliteValue(a.montant_total, heuresParProjet[a.id] ?? 0) ?? -Infinity;
          const rb = rentabiliteValue(b.montant_total, heuresParProjet[b.id] ?? 0) ?? -Infinity;
          cmp = ra - rb;
          break;
        }
      }
      return sortDir === "desc" ? -cmp : cmp;
    });

    return list;
  }, [projets, heuresParProjet, tjmParProjet, filterType, filterStatut, searchQuery, sortField, sortDir]);

  function openCreate() {
    setEditingProjet(null);
    setDialogOpen(true);
  }

  function openEdit(projet: Projet) {
    setEditingProjet(projet);
    setDialogOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const supabase = createClient();
    const { error } = await supabase.from("projets").delete().eq("id", deleteTarget.id);
    if (error) {
      toast.error("Erreur", { description: "Impossible de supprimer le projet." });
    } else {
      toast.success("Projet supprime");
      fetchProjets();
    }
    setDeleteTarget(null);
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ArrowUpDown className="size-3 text-muted-foreground/50" />;
    return sortDir === "asc"
      ? <ArrowUp className="size-3" />
      : <ArrowDown className="size-3" />;
  }


  // ───── Refonte : rendu (lot 3) ─────
  const [view, setView] = useState<ViewMode>("tableau");

  const emptyAction = (
    <Button onClick={openCreate}>
      <Plus />
      Nouveau projet
    </Button>
  );

  function renderStatutBadge(statut: ProjetStatut) {
    return <Badge variant="outline">{statutLabel[statut]}</Badge>;
  }

  function renderTjm(projet: Projet) {
    if (projet.type !== "client") return <span className="text-muted-foreground">—</span>;
    const t = tjmParProjet[projet.id];
    if (!t) return <span className="text-muted-foreground">—</span>;
    return (
      <span className="tabular-nums" title={`Base sur le devis « ${t.libelle} » — ${formatEuro(t.montant)} / ${t.jours} j`}>
        <Amount value={t.valeur} />/j
      </span>
    );
  }

  return (
    <>
      <PageHeader
        title="Projets"
        actions={[{ label: "Nouveau projet", icon: Plus, onSelect: openCreate }]}
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Input
            placeholder="Rechercher un projet ou un client"
            aria-label="Rechercher un projet"
            value={searchQuery}
            onChange={(e) => setFilter("q", e.target.value)}
            className="md:max-w-xs"
          />
          <div className="grid grid-cols-2 gap-3 md:flex">
            <Select value={filterType} items={[{ value: "tous", label: "Tous les types" }, { value: "client", label: "Client" }, { value: "interne", label: "Interne" }, { value: "prospect", label: "Prospect" }]} onValueChange={(v) => setFilter("type", v ?? "tous")}>
              <SelectTrigger aria-label="Type de projet" className="w-full md:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Tous les types</SelectItem>
                <SelectItem value="client">Client</SelectItem>
                <SelectItem value="interne">Interne</SelectItem>
                <SelectItem value="prospect">Prospect</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatut} items={[{ value: "tous", label: "Tous les statuts" }, ...(Object.keys(statutLabel) as ProjetStatut[]).map((s) => ({ value: s, label: statutLabel[s] }))]} onValueChange={(v) => setFilter("statut", v ?? "tous")}>
              <SelectTrigger aria-label="Statut du projet" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Tous les statuts</SelectItem>
                {(Object.keys(statutLabel) as ProjetStatut[]).map((s) => (
                  <SelectItem key={s} value={s}>{statutLabel[s]}</SelectItem>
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

        {loading ? (
          <LoadingState rows={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={() => { setLoading(true); fetchProjets(); }} />
        ) : filteredProjets.length === 0 ? (
          <EmptyState
            title="Aucun projet"
            description="Modifiez les filtres ou créez un premier projet."
            action={emptyAction}
          />
        ) : (
          <>
            {/* Tableau : bureau seulement, en vue tableau. Sur mobile, une carte par ligne. */}
            <div className={cn(view === "tableau" ? "hidden desk:block" : "hidden")}>
              <div className="overflow-hidden rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <button type="button" className="flex items-center gap-1" onClick={() => toggleSort("nom")}>
                          Nom <SortIcon field="nom" />
                        </button>
                      </TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Signé</TableHead>
                      <TableHead className="text-right">
                        <button type="button" className="ml-auto flex items-center gap-1" onClick={() => toggleSort("paye")}>
                          Payé <SortIcon field="paye" />
                        </button>
                      </TableHead>
                      <TableHead className="text-right">
                        <button type="button" className="ml-auto flex items-center gap-1" onClick={() => toggleSort("heures")}>
                          Heures <SortIcon field="heures" />
                        </button>
                      </TableHead>
                      <TableHead className="text-right">
                        <button type="button" className="ml-auto flex items-center gap-1" onClick={() => toggleSort("tjm")}>
                          TJM <SortIcon field="tjm" />
                        </button>
                      </TableHead>
                      <TableHead className="text-right">
                        <button type="button" className="ml-auto flex items-center gap-1" onClick={() => toggleSort("rentabilite")}>
                          €/h <SortIcon field="rentabilite" />
                        </button>
                      </TableHead>
                      <TableHead className="w-24 text-right"><span className="sr-only">Actions</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProjets.map((projet) => {
                      const isClient = projet.type === "client";
                      const heures = heuresParProjet[projet.id] ?? 0;
                      return (
                        <TableRow key={projet.id}>
                          <TableCell>
                            <Link href={`/projets/${projet.id}`} className="font-medium hover:underline">
                              {projet.nom}
                            </Link>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{projet.client || "—"}</TableCell>
                          <TableCell><Badge variant="secondary">{typeLabel[projet.type]}</Badge></TableCell>
                          <TableCell>{renderStatutBadge(projet.statut)}</TableCell>
                          <TableCell className="text-right">
                            {isClient ? <Amount value={projet.montant_signe} /> : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell className="text-right">
                            {isClient ? <Amount value={projet.montant_paye} /> : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">
                            {heures > 0 ? formatHeures(heures) : "—"}
                          </TableCell>
                          <TableCell className="text-right">{renderTjm(projet)}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {isClient ? rentabiliteLabel(projet.montant_total, heures) : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${projet.nom}`} onClick={() => openEdit(projet)}>
                                <Pencil />
                              </Button>
                              <Button variant="ghost" size="icon-sm" aria-label={`Supprimer ${projet.nom}`} onClick={() => setDeleteTarget(projet)}>
                                <Trash2 />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Cartes : vue cartes sur tous les écrans, et toujours sur mobile */}
            <ul className={cn(
              "grid grid-cols-1 gap-3 desk:grid-cols-2 xl:grid-cols-3",
              view === "tableau" && "desk:hidden"
            )}>
              {filteredProjets.map((projet) => {
                const isClient = projet.type === "client";
                const heures = heuresParProjet[projet.id] ?? 0;
                return (
                  <li key={projet.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/projets/${projet.id}`} className="font-heading text-base font-medium hover:underline">
                          {projet.nom}
                        </Link>
                        <p className="truncate text-sm text-muted-foreground">{projet.client || "—"}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Badge variant="secondary">{typeLabel[projet.type]}</Badge>
                        {renderStatutBadge(projet.statut)}
                      </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      <dt className="text-muted-foreground">Signé</dt>
                      <dd className="text-right tabular-nums">{isClient ? <Amount value={projet.montant_signe} /> : "—"}</dd>
                      <dt className="text-muted-foreground">Payé</dt>
                      <dd className="text-right tabular-nums">{isClient ? <Amount value={projet.montant_paye} /> : "—"}</dd>
                      <dt className="text-muted-foreground">Heures</dt>
                      <dd className="text-right tabular-nums">{heures > 0 ? formatHeures(heures) : "—"}</dd>
                      <dt className="text-muted-foreground">TJM</dt>
                      <dd className="text-right">{renderTjm(projet)}</dd>
                    </dl>
                    <div className="flex justify-end gap-2 border-t border-border pt-3">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(projet)}>
                        <Pencil /> Modifier
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(projet)} aria-label={`Supprimer ${projet.nom}`}>
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <ProjetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={fetchProjets}
        projet={editingProjet}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title="Supprimer ce projet ?"
        description={deleteTarget ? `« ${deleteTarget.nom} » et ses données liées seront supprimés. Cette action est irréversible.` : undefined}
        confirmLabel="Supprimer"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
