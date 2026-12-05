"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Objectif, Parametre, TransactionCA } from "@/lib/types";
import { formatEuro } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/states";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { SidePanel } from "@/components/side-panel";
import { DetailDialog } from "@/components/detail-dialog";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, Pencil, Target } from "lucide-react";
import { toast } from "sonner";

const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const MOIS_COURT = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const CURRENT_YEAR = new Date().getFullYear();
/** Années proposées : de 2024 jusqu'à l'année N+1 incluse. */
const YEARS = Array.from({ length: CURRENT_YEAR + 1 - 2024 + 1 }, (_, i) => 2024 + i);

interface ObjectifRow {
  mois: number;
  tjm_cible: string;
  ca_cible: string;
}

function computeJours(caCible: string, tjmCible: string): number {
  const ca = parseFloat(caCible) || 0;
  const tjm = parseFloat(tjmCible) || 0;
  if (tjm <= 0) return 0;
  return Math.round((ca / tjm) * 10) / 10;
}

export default function ObjectifsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [objectifCaAnnuel, setObjectifCaAnnuel] = useState("");
  const [objectifs, setObjectifs] = useState<ObjectifRow[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [hasObjectifs, setHasObjectifs] = useState(false);
  const [devisSignes, setDevisSignes] = useState<{ montant_total: number; jours_signes: number; date_signature: string | null; created_at: string }[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const [objectifsRes, transactionsRes, paramRes, devisRes] = await Promise.all([
        supabase.from("objectifs").select("*").eq("annee", selectedYear).order("mois", { ascending: true }),
        supabase
          .from("transactions_ca")
          .select("*")
          .in("statut", ["paye", "en_attente"])
          .gte("date", `${selectedYear}-01-01`)
          .lte("date", `${selectedYear}-12-31`),
        supabase.from("parametres").select("*"),
        supabase.from("devis").select("montant_total, jours_signes, date_signature, created_at").eq("statut", "signe"),
      ]);
      const firstError = objectifsRes.error || transactionsRes.error || paramRes.error;
      setDevisSignes((devisRes.data as typeof devisSignes) ?? []);
      if (firstError) {
        setError("Impossible de charger les objectifs.");
        toast.error("Erreur de chargement", { description: firstError.message });
        return;
      }
      const dbObjectifs = (objectifsRes.data as Objectif[]) ?? [];
      const annuel = dbObjectifs.find((o) => o.mois === 0);
      setObjectifCaAnnuel(annuel ? String(annuel.ca_cible) : "");
      setHasObjectifs(dbObjectifs.some((o) => o.mois !== 0));
      const rows: ObjectifRow[] = [];
      for (let m = 1; m <= 12; m++) {
        const existing = dbObjectifs.find((o) => o.mois === m);
        rows.push({
          mois: m,
          tjm_cible: existing ? String(existing.tjm_cible) : "450",
          ca_cible: existing ? String(existing.ca_cible) : "",
        });
      }
      setObjectifs(rows);
      setTransactions((transactionsRes.data as TransactionCA[]) ?? []);
      setParametres((paramRes.data as Parametre[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger les objectifs.");
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) fetchData();
    });
    return () => {
      active = false;
    };
  }, [fetchData]);

  function updateObjectif(index: number, field: "tjm_cible" | "ca_cible", value: string) {
    setObjectifs((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function repartirSurDouzeMois() {
    const annuel = parseFloat(objectifCaAnnuel) || 0;
    if (annuel <= 0) {
      toast.error("Saisissez d'abord un objectif annuel");
      return;
    }
    const parMois = Math.round(annuel / 12);
    setObjectifs((prev) => prev.map((o) => ({ ...o, ca_cible: String(parMois) })));
    toast.success(`Répartition : ${formatEuro(parMois)} / mois`);
  }

  async function partirDeLAnneePrecedente() {
    const { data, error: err } = await createClient()
      .from("objectifs")
      .select("*")
      .eq("annee", selectedYear - 1)
      .order("mois", { ascending: true });
    if (err || !data || data.length === 0) {
      toast.error(`Aucun objectif en ${selectedYear - 1}`);
      return;
    }
    const rows = (data as Objectif[]).filter((o) => o.mois !== 0);
    const annuel = (data as Objectif[]).find((o) => o.mois === 0);
    setObjectifCaAnnuel(annuel ? String(annuel.ca_cible) : "");
    setObjectifs(
      Array.from({ length: 12 }, (_, i) => {
        const src = rows.find((o) => o.mois === i + 1);
        return { mois: i + 1, tjm_cible: src ? String(src.tjm_cible) : "450", ca_cible: src ? String(src.ca_cible) : "" };
      })
    );
    setPanelOpen(true);
  }

  function handleAnnuelBlur() {
    const annuel = parseFloat(objectifCaAnnuel) || 0;
    if (annuel <= 0) return;
    const tousVides = objectifs.every((o) => (parseFloat(o.ca_cible) || 0) === 0);
    if (tousVides) {
      const parMois = Math.round(annuel / 12);
      setObjectifs((prev) => prev.map((o) => ({ ...o, ca_cible: String(parMois) })));
    }
  }

  async function saveObjectifs() {
    setSaving(true);
    const monthlyRows = objectifs.map((o) => {
      const tjm = parseFloat(o.tjm_cible) || 0;
      const ca = parseFloat(o.ca_cible) || 0;
      const jours = tjm > 0 ? Math.round((ca / tjm) * 10) / 10 : 0;
      return { annee: selectedYear, mois: o.mois, tjm_cible: tjm, ca_cible: ca, jours_cibles: jours };
    });
    const annuelRow = { annee: selectedYear, mois: 0, tjm_cible: 0, ca_cible: parseFloat(objectifCaAnnuel) || 0, jours_cibles: 0 };
    const { error: err } = await createClient().from("objectifs").upsert([annuelRow, ...monthlyRows], { onConflict: "annee,mois" });
    if (err) toast.error("Erreur de sauvegarde", { description: err.message });
    else {
      toast.success("Objectifs sauvegardés");
      setPanelOpen(false);
      fetchData();
    }
    setSaving(false);
  }

  const totalMensuel = useMemo(() => objectifs.reduce((sum, o) => sum + (parseFloat(o.ca_cible) || 0), 0), [objectifs]);

  const caRealiseParMois = useMemo(() => {
    const map: Record<number, number> = {};
    for (let m = 1; m <= 12; m++) map[m] = 0;
    for (const t of transactions) {
      const mois = new Date(t.date).getMonth() + 1;
      map[mois] = (map[mois] || 0) + Number(t.montant);
    }
    return map;
  }, [transactions]);

  const objectifAnnuelNum = parseFloat(objectifCaAnnuel) || 0;
  const joursCiblesTotal = objectifs.reduce((s, o) => s + computeJours(o.ca_cible, o.tjm_cible), 0);
  const tjmMoyen = joursCiblesTotal > 0 ? totalMensuel / joursCiblesTotal : 0;
  const tauxUrssaf = parseFloat(parametres.find((p) => p.cle === "taux_urssaf")?.valeur ?? "") || 0;
  const tauxImpots = parseFloat(parametres.find((p) => p.cle === "taux_impots")?.valeur ?? "") || 0;
  const salaireNetCible = (objectifAnnuelNum * (1 - tauxUrssaf - tauxImpots)) / 12;

  const joursOuvres = useMemo(() => {
    let n = 0;
    const d = new Date(selectedYear, 0, 1);
    while (d.getFullYear() === selectedYear) {
      if (d.getDay() !== 0 && d.getDay() !== 6) n++;
      d.setDate(d.getDate() + 1);
    }
    return n;
  }, [selectedYear]);
  const tjmSigne = useMemo(() => {
    const signes = devisSignes.filter((d) => new Date(d.date_signature ?? d.created_at).getFullYear() === selectedYear);
    const jours = signes.reduce((t, d) => t + (d.jours_signes ?? 0), 0);
    const montant = signes.reduce((t, d) => t + (d.montant_total ?? 0), 0);
    return jours > 0 ? Math.round(montant / jours) : 0;
  }, [devisSignes, selectedYear]);

  const chartData = objectifs.map((o) => {
    const objectif = parseFloat(o.ca_cible) || 0;
    const tjm = parseFloat(o.tjm_cible) || 0;
    const jours = tjm > 0 ? Math.round((objectif / tjm) * 10) / 10 : 0;
    const realise = Math.round(caRealiseParMois[o.mois] ?? 0);
    return {
      label: MOIS_COURT[o.mois - 1],
      sub: `${jours} j · ${formatEuro(tjm)}`,
      vert: Math.min(realise, Math.round(objectif)),
      ambre: Math.max(0, realise - Math.round(objectif)),
      reste: Math.max(0, Math.round(objectif) - realise),
    };
  });

  const pageActions = [{ label: "Modifier les objectifs", icon: Pencil, onSelect: () => setPanelOpen(true) }];

  const yearFilter = (
    <Select value={String(selectedYear)} items={YEARS.map((y) => ({ value: String(y), label: String(y) }))} onValueChange={(v) => setSelectedYear(Number(v))}>
      <SelectTrigger className="w-36" aria-label="Année"><SelectValue /></SelectTrigger>
      <SelectContent>
        {YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  if (error) {
    return (
      <>
        <PageHeader title="Objectifs" filters={yearFilter} filtersSummary={String(selectedYear)} />
        <ErrorState description={error} onRetry={() => fetchData()} />
      </>
    );
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Objectifs" filters={yearFilter} filtersSummary={String(selectedYear)} actions={pageActions} />
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </>
    );
  }

  const editor = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="obj-annuel">Objectif CA annuel {selectedYear} (€)</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input id="obj-annuel" type="number" min="0" step="1000" className="w-full sm:w-48" placeholder="Ex : 60000" value={objectifCaAnnuel} onChange={(e) => setObjectifCaAnnuel(e.target.value)} onBlur={handleAnnuelBlur} />
          <Button variant="outline" onClick={repartirSurDouzeMois}>Répartir sur 12 mois</Button>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-normal">Mois</th>
              <th className="px-3 py-2 text-right font-normal">Jours</th>
              <th className="px-3 py-2 font-normal">TJM</th>
              <th className="px-3 py-2 font-normal">CA cible</th>
            </tr>
          </thead>
          <tbody>
            {objectifs.map((o, i) => (
              <tr key={o.mois} className="border-t border-border">
                <td className="px-3 py-2">{MOIS[o.mois - 1]}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{computeJours(o.ca_cible, o.tjm_cible) || "—"}</td>
                <td className="px-3 py-2"><Input type="number" min="0" step="10" className="w-24" aria-label={`TJM ${MOIS[o.mois - 1]}`} value={o.tjm_cible} onChange={(e) => updateObjectif(i, "tjm_cible", e.target.value)} /></td>
                <td className="px-3 py-2"><Input type="number" min="0" step="100" className="w-28" aria-label={`CA cible ${MOIS[o.mois - 1]}`} value={o.ca_cible} onChange={(e) => updateObjectif(i, "ca_cible", e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-border font-medium">
            <tr>
              <td className="px-3 py-2">Total</td>
              <td />
              <td />
              <td className="px-3 py-2 tabular-nums">{formatEuro(totalMensuel)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="flex justify-end">
        <Button onClick={saveObjectifs} disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
      </div>
    </div>
  );

  if (!hasObjectifs && objectifAnnuelNum === 0) {
    return (
      <>
        <PageHeader title="Objectifs" filters={yearFilter} filtersSummary={String(selectedYear)} actions={pageActions} />
        <EmptyState
          icon={Target}
          title={`Pas encore d'objectifs ${selectedYear}`}
          description="Définissez un TJM et un nombre de jours par mois. Le CA cible, le salaire net cible et la ligne d'objectif de vos statistiques en découlent."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={partirDeLAnneePrecedente} variant="outline">Partir des objectifs {selectedYear - 1}</Button>
              <Button onClick={() => setPanelOpen(true)}>Définir l&apos;année</Button>
            </div>
          }
        />
        <SidePanel open={panelOpen} onOpenChange={setPanelOpen} title={`Objectifs ${selectedYear}`} description="Modifiez toute l'année d'un coup. Rien n'est enregistré avant « Enregistrer ».">
          {editor}
        </SidePanel>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Objectifs" filters={yearFilter} filtersSummary={String(selectedYear)} actions={pageActions} />

      <div className="flex flex-col gap-6">
        <KpiGrid>
          <KpiCard label="CA cible" value={<Amount value={objectifAnnuelNum} />} footer={<span>Réalisé <Amount value={Object.values(caRealiseParMois).reduce((t, v) => t + v, 0)} /> · {objectifAnnuelNum > 0 ? Math.round((Object.values(caRealiseParMois).reduce((t, v) => t + v, 0) / objectifAnnuelNum) * 100) : 0} %</span>} />
          <KpiCard label="Jours cibles" value={`${Math.round(joursCiblesTotal * 10) / 10} j`} footer={<span>{joursOuvres > 0 ? `${Math.round((joursCiblesTotal / joursOuvres) * 100)} % des ${joursOuvres} jours ouvrés` : "CA ÷ TJM, sur 12 mois"}</span>} />
          <KpiCard label="TJM cible moyen" value={tjmMoyen > 0 ? <Amount value={tjmMoyen} /> : "—"} footer={<span>Signé : <Amount value={tjmSigne} /> / j</span>} />
          <KpiCard label="Salaire net cible" value={objectifAnnuelNum > 0 ? <Amount value={salaireNetCible} /> : "—"} footer={<span>Après URSSAF et frais, avant impôts</span>} />
        </KpiGrid>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="font-heading text-xl font-medium">Objectifs mensuels {selectedYear}</CardTitle>
              <CardDescription>CA cible de chaque mois (jours × TJM) et CA payé à ce jour.</CardDescription>
            </div>
            <Button variant="ghost" size="icon" aria-label="Voir le détail mensuel" onClick={() => setDetailOpen(true)}>
              <Eye />
            </Button>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={(props: unknown) => {
                    const p = props as { x: number; y: number; payload: { value: string; index?: number }; index?: number };
                    const sub = chartData[p.index ?? 0]?.sub ?? "";
                    return (
                      <text x={p.x} y={p.y + 12} textAnchor="middle" fill="var(--muted-foreground)" fontSize={12}>
                        <tspan x={p.x} dy="0">{p.payload.value}</tspan>
                        <tspan x={p.x} dy="16" fontSize={11}>{sub}</tspan>
                      </text>
                    );
                  }}
                />
                <YAxis tickFormatter={(v) => formatEuro(Number(v))} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} width={72} />
                <Tooltip cursor={{ fill: "var(--secondary)" }} formatter={(v, nom) => [formatEuro(Number(v)), String(nom)]} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="vert" name="CA payé" stackId="o" fill="var(--chart-1)" />
                <Bar dataKey="ambre" name="Au-delà de l'objectif" stackId="o" fill="var(--chart-4)" />
                <Bar dataKey="reste" name="Objectif du mois" stackId="o" fill="color-mix(in oklab, var(--foreground) 10%, transparent)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <SidePanel open={panelOpen} onOpenChange={setPanelOpen} title={`Objectifs ${selectedYear}`} description="Modifiez toute l'année d'un coup. Rien n'est enregistré avant « Enregistrer ».">
        {editor}
      </SidePanel>

      <DetailDialog open={detailOpen} onOpenChange={setDetailOpen} title="Détail mensuel" description={`${selectedYear} · CA cible et réalisé par mois`}>
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr><th className="py-2 font-normal">Mois</th><th className="py-2 text-right font-normal">CA cible</th><th className="py-2 text-right font-normal">Réalisé</th><th className="py-2 text-right font-normal">Écart</th></tr>
          </thead>
          <tbody>
            {objectifs.map((o) => {
              const ca = parseFloat(o.ca_cible) || 0;
              const realise = caRealiseParMois[o.mois] ?? 0;
              const ecart = realise - ca;
              return (
                <tr key={o.mois} className="border-t border-border">
                  <td className="py-2">{MOIS[o.mois - 1]}</td>
                  <td className="py-2 text-right tabular-nums">{formatEuro(ca)}</td>
                  <td className="py-2 text-right tabular-nums">{formatEuro(realise)}</td>
                  <td className={`py-2 text-right tabular-nums ${ca > 0 ? (ecart >= 0 ? "text-success" : "text-destructive") : ""}`}>{ca > 0 ? `${ecart >= 0 ? "+" : ""}${formatEuro(ecart)}` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DetailDialog>
    </>
  );
}
