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
import { ResponsiveTable } from "@/components/responsive-table";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Segmented } from "@/components/segmented";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProjetDialog } from "./projet-dialog";
import { ProjetPastille } from "@/components/projet-identite";
import { cn } from "@/lib/utils";

const TYPES_PROJET: { value: ProjetType; label: string }[] = [
  { value: "client", label: "Client" },
  { value: "interne", label: "Interne" },
  { value: "prospect", label: "Prospect" },
];

const statutLabel: Record<ProjetStatut, string> = {
  en_cours: "Actif",
  cloture: "Terminé",
  pas_signe: "Pas signé",
  prospection: "Prospection",
};

const statutTone: Record<ProjetStatut, string> = {
  en_cours: "bg-success",
  cloture: "bg-muted-foreground",
  pas_signe: "bg-destructive",
  prospection: "bg-warning",
};


type SortField = "activite" | "nom" | "ca" | "heures";
type ViewMode = "cartes" | "tableau";

const sortLabel: Record<SortField, string> = {
  activite: "Activité récente",
  nom: "Nom (A → Z)",
  ca: "CA décroissant",
  heures: "Heures décroissantes",
};

function ProjetCard({ projet, ca, caLabel, heures, facture, derniere, onEdit }: {
  projet: Projet;
  ca: number;
  caLabel: string;
  heures: number;
  facture: number;
  derniere: string | null;
  onEdit: () => void;
}) {
  return (
    <li className="relative flex flex-col gap-4 rounded-xl border border-border bg-card/60 p-5 backdrop-blur-xl transition-colors hover:bg-card/80 focus-within:ring-3 focus-within:ring-ring/50">
      <Link href={`/projets/${projet.id}`} aria-label={`Ouvrir ${projet.nom}`} className="absolute inset-0 rounded-xl outline-none" />
      <div className="pointer-events-none flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <ProjetPastille projet={projet} taille="sm" />
            <span className="truncate font-heading text-lg font-medium">{projet.nom}</span>
          </div>
          <p className="truncate text-sm text-muted-foreground">{projet.client || "—"}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant="outline" className="gap-1.5">
            <span className={cn("size-1.5 rounded-full", statutTone[projet.statut])} aria-hidden />
            {statutLabel[projet.statut]}
          </Badge>
          <Button variant="secondary" size="icon" aria-label={`Modifier ${projet.nom}`} className="pointer-events-auto relative" onClick={onEdit}>
            <Pencil />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col">
          <span className="font-mono text-2xl tabular-nums"><Amount value={ca} /></span>
          <span className="text-sm text-muted-foreground">{caLabel}</span>
        </div>
        <div className="flex flex-col">
          <span className="font-mono text-2xl tabular-nums">{formatHeures(heures)}</span>
          <span className="text-sm text-muted-foreground">Heures {new Date().getFullYear()}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, facture)}%` }} />
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
          <span>{Math.round(facture)} % facturé</span>
          <span>Dernière activité {derniere ? new Date(derniere).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—"}</span>
        </div>
      </div>
    </li>
  );
}

export default function ProjetsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const year = new Date().getFullYear();

  const [projets, setProjets] = useState<Projet[]>([]);
  const [heuresAnnee, setHeuresAnnee] = useState<Record<string, number>>({});
  const [caAnnee, setCaAnnee] = useState<Record<string, number>>({});
  const [caTotal, setCaTotal] = useState<Record<string, number>>({});
  const [derniereActivite, setDerniereActivite] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProjet, setEditingProjet] = useState<Projet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Projet | null>(null);

  const filterStatut = (searchParams.get("statut") ?? "tous") as "tous" | ProjetStatut;
  const filterClient = searchParams.get("client") ?? "tous";
  const filterType = searchParams.get("type") ?? "tous";
  const searchQuery = searchParams.get("q") ?? "";
  const sortField = (searchParams.get("sort") ?? "activite") as SortField;
  const view = (searchParams.get("vue") ?? "cartes") as ViewMode;

  function setParam(key: string, value: string, defaut: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === defaut || value === "") params.delete(key);
    else params.set(key, value);
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "/projets", { scroll: false });
  }

  const fetchProjets = useCallback(async () => {
    try {
      const supabase = createClient();
      type SessionRow = { projet_id: string; duree: number; date: string };
      async function fetchAllSessionRows() {
        const all: SessionRow[] = [];
        const PAGE_SIZE = 1000;
        let from = 0;
        for (;;) {
          const { data, error } = await supabase.from("sessions_heures").select("projet_id, duree, date").range(from, from + PAGE_SIZE - 1);
          if (error) return { data: null, error };
          all.push(...((data as SessionRow[]) ?? []));
          if ((data?.length ?? 0) < PAGE_SIZE) break;
          from += PAGE_SIZE;
        }
        return { data: all, error: null };
      }
      const [projetsRes, identitesRes, sessionsRes, txRes] = await Promise.all([
        supabase.from("projets_with_ca").select("*").order("created_at", { ascending: false }),
        supabase.from("projets").select("id, couleur, icone, logo_path"),
        fetchAllSessionRows(),
        supabase.from("transactions_ca").select("projet_id, montant, statut, date, date_paiement"),
      ]);
      if (projetsRes.error) {
        setError("Impossible de charger les projets.");
        toast.error("Erreur de chargement", { description: projetsRes.error.message });
        return;
      }
      // Couleur et icône viennent de la table projets (la vue ne les contient pas)
      const identites = new Map((identitesRes.data ?? []).map((i) => [i.id as string, i]));
      setProjets(((projetsRes.data as Projet[]) ?? []).map((p) => ({ ...p, couleur: identites.get(p.id)?.couleur ?? null, icone: identites.get(p.id)?.icone ?? null, logo_path: identites.get(p.id)?.logo_path ?? null })));

      const heures: Record<string, number> = {};
      const derniere: Record<string, string> = {};
      for (const s of sessionsRes.data ?? []) {
        if (new Date(s.date).getFullYear() === year) heures[s.projet_id] = (heures[s.projet_id] ?? 0) + s.duree;
        if (!derniere[s.projet_id] || s.date > derniere[s.projet_id]) derniere[s.projet_id] = s.date;
      }
      setHeuresAnnee(heures);

      const ca: Record<string, number> = {};
      const caTous: Record<string, number> = {};
      for (const t of (txRes.data as { projet_id: string; montant: number; statut: string; date: string; date_paiement: string | null }[]) ?? []) {
        const d = t.date_paiement ?? t.date;
        if (["paye", "en_attente", "signe"].includes(t.statut)) {
          caTous[t.projet_id] = (caTous[t.projet_id] ?? 0) + t.montant;
          if (new Date(d).getFullYear() === year) ca[t.projet_id] = (ca[t.projet_id] ?? 0) + t.montant;
        }
        if (!derniere[t.projet_id] || d > derniere[t.projet_id]) derniere[t.projet_id] = d;
      }
      setCaAnnee(ca);
      setCaTotal(caTous);
      setDerniereActivite(derniere);
      setError(null);
    } catch {
      setError("Impossible de charger les projets.");
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) fetchProjets();
    });
    return () => {
      active = false;
    };
  }, [fetchProjets]);

  /** CA affiché : total toutes années pour les clients, année en cours pour les autres. */
  function caDe(p: Projet): number {
    return p.type === "client" ? caTotal[p.id] ?? 0 : caAnnee[p.id] ?? 0;
  }

  const clients = useMemo(() => [...new Set(projets.map((p) => p.client).filter(Boolean))].sort(), [projets]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projets.filter((p) => {
      if (filterStatut !== "tous" && p.statut !== filterStatut) return false;
      if (filterClient !== "tous" && p.client !== filterClient) return false;
      if (filterType !== "tous" && p.type !== filterType) return false;
      if (q && !`${p.nom} ${p.client ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortField === "nom") return a.nom.localeCompare(b.nom);
      if (sortField === "ca") return caDe(b) - caDe(a);
      if (sortField === "heures") return (heuresAnnee[b.id] ?? 0) - (heuresAnnee[a.id] ?? 0);
      return (derniereActivite[b.id] ?? "").localeCompare(derniereActivite[a.id] ?? "");
    });
  }, [projets, searchQuery, filterStatut, filterClient, filterType, sortField, caAnnee, caTotal, heuresAnnee, derniereActivite]);

  function openCreate() {
    setEditingProjet(null);
    setDialogOpen(true);
  }
  function openEdit(p: Projet) {
    setEditingProjet(p);
    setDialogOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const { error } = await createClient().from("projets").delete().eq("id", deleteTarget.id);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer le projet." });
    else {
      toast.success("Projet supprimé");
      fetchProjets();
    }
    setDeleteTarget(null);
  }

  const factureOf = (p: Projet) => (p.montant_total > 0 ? ((p.montant_paye ?? 0) / p.montant_total) * 100 : 0);

  if (loading) {
    return (
      <>
        <PageHeader title="Projets" actions={[{ label: "Nouveau projet", icon: Plus, onSelect: openCreate }]} />
        <LoadingState rows={4} />
      </>
    );
  }
  if (error) {
    return (
      <>
        <PageHeader title="Projets" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchProjets(); }} />
      </>
    );
  }

  const filtres = (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      <Input placeholder="Rechercher un projet" aria-label="Rechercher un projet" value={searchQuery} onChange={(e) => setParam("q", e.target.value, "")} className="md:max-w-xs" />
      <div className="grid grid-cols-2 gap-3 md:flex">
        <Select value={filterStatut} items={[{ value: "tous", label: "Tous les statuts" }, ...(Object.keys(statutLabel) as ProjetStatut[]).map((s) => ({ value: s, label: statutLabel[s] }))]} onValueChange={(v) => setParam("statut", v ?? "tous", "tous")}>
          <SelectTrigger aria-label="Statut" className="w-full md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="tous">Tous les statuts</SelectItem>
            {(Object.keys(statutLabel) as ProjetStatut[]).map((s) => <SelectItem key={s} value={s}>{statutLabel[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterType} items={[{ value: "tous", label: "Tous les types" }, ...TYPES_PROJET.map((t) => ({ value: t.value, label: t.label }))]} onValueChange={(v) => setParam("type", v ?? "tous", "tous")}>
          <SelectTrigger aria-label="Type" className="w-full md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="tous">Tous les types</SelectItem>
            {TYPES_PROJET.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterClient} items={[{ value: "tous", label: "Tous les clients" }, ...clients.map((c) => ({ value: c, label: c }))]} onValueChange={(v) => setParam("client", v ?? "tous", "tous")}>
          <SelectTrigger aria-label="Client" className="w-full md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="tous">Tous les clients</SelectItem>
            {clients.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Select value={sortField} items={(Object.keys(sortLabel) as SortField[]).map((s) => ({ value: s, label: sortLabel[s] }))} onValueChange={(v) => setParam("sort", v ?? "activite", "activite")}>
        <SelectTrigger aria-label="Tri" className="w-full md:w-48"><SelectValue /></SelectTrigger>
        <SelectContent>
          {(Object.keys(sortLabel) as SortField[]).map((s) => <SelectItem key={s} value={s}>{sortLabel[s]}</SelectItem>)}
        </SelectContent>
      </Select>
      <div className="md:ml-auto">
        <Segmented label="Affichage" value={view} onChange={(v) => setParam("vue", v, "cartes")} options={[{ value: "cartes", label: "Cartes" }, { value: "tableau", label: "Tableau" }]} />
      </div>
    </div>
  );

  const SortHead = ({ field, label }: { field: "nom" | "ca" | "heures"; label: string }) => (
    <button type="button" className="flex items-center gap-1" onClick={() => setParam("sort", field, "activite")}>
      {label}
      {sortField === field ? <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 text-muted-foreground/50" />}
    </button>
  );

  return (
    <>
      <PageHeader title="Projets" actions={[{ label: "Nouveau projet", icon: Plus, onSelect: openCreate }]} />

      <div className="flex flex-col gap-4">
        {filtres}

        {projets.length === 0 ? (
          <EmptyState title="Aucun projet" description="Crée ton premier projet pour suivre ton CA, tes heures et tes devis au même endroit." action={<Button onClick={openCreate}><Plus /> Nouveau projet</Button>} />
        ) : filtered.length === 0 ? (
          <EmptyState title="Aucun projet ne correspond" description="Modifiez les filtres ou la recherche." />
        ) : view === "cartes" ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <ProjetCard
                key={p.id}
                projet={p}
                ca={caDe(p)}
                caLabel={p.type === "client" ? "CA total" : `CA ${year}`}
                heures={heuresAnnee[p.id] ?? 0}
                facture={factureOf(p)}
                derniere={derniereActivite[p.id] ?? null}
                onEdit={() => openEdit(p)}
              />
            ))}
          </ul>
        ) : (
          <ResponsiveTable>
            <div className="overflow-hidden rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead><SortHead field="nom" label="Nom" /></TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right"><SortHead field="ca" label="CA" /></TableHead>
                    <TableHead className="text-right"><SortHead field="heures" label={`Heures ${year}`} /></TableHead>
                    <TableHead className="text-right">% facturé</TableHead>
                    <TableHead className="w-24 text-right"><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell><span className="flex items-center gap-2.5"><ProjetPastille projet={p} taille="sm" /><Link href={`/projets/${p.id}`} className="font-medium hover:underline">{p.nom}</Link></span></TableCell>
                      <TableCell className="text-muted-foreground">{p.client || "—"}</TableCell>
                      <TableCell><Badge variant="outline">{statutLabel[p.statut]}</Badge></TableCell>
                      <TableCell className="text-right tabular-nums"><Amount value={caDe(p)} /></TableCell>
                      <TableCell className="text-right tabular-nums">{formatHeures(heuresAnnee[p.id] ?? 0)}</TableCell>
                      <TableCell className="text-right tabular-nums">{Math.round(factureOf(p))} %</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${p.nom}`} onClick={() => openEdit(p)}><Pencil /></Button>
                          <Button variant="ghost" size="icon-sm" aria-label={`Supprimer ${p.nom}`} onClick={() => setDeleteTarget(p)}><Trash2 /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </ResponsiveTable>
        )}
      </div>

      <ProjetDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={fetchProjets} projet={editingProjet} />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Supprimer ce projet ?"
        description={deleteTarget ? `« ${deleteTarget.nom} » et ses données liées seront supprimés. Cette action est irréversible.` : undefined}
        confirmLabel="Supprimer"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
