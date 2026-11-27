"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Objectif, Parametre, TransactionCA } from "@/lib/types";
import { formatEuro } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/states";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { toast } from "sonner";
import { CheckCircle2, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const MOIS_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const YEARS = [2024, 2025, 2026, 2027];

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

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const [objectifsRes, transactionsRes, paramRes] = await Promise.all([
        supabase.from("objectifs").select("*").eq("annee", selectedYear).order("mois", { ascending: true }),
        supabase
          .from("transactions_ca")
          .select("*")
          .in("statut", ["paye", "en_attente"])
          .gte("date", `${selectedYear}-01-01`)
          .lte("date", `${selectedYear}-12-31`),
        supabase.from("parametres").select("*"),
      ]);
      const firstError = objectifsRes.error || transactionsRes.error || paramRes.error;
      if (firstError) {
        setError("Impossible de charger les objectifs.");
        toast.error("Erreur de chargement", { description: firstError.message });
        return;
      }
      const dbObjectifs = (objectifsRes.data as Objectif[]) ?? [];
      // Mois = 0 représente l'objectif annuel global
      const annuel = dbObjectifs.find((o) => o.mois === 0);
      setObjectifCaAnnuel(annuel ? String(annuel.ca_cible) : "");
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
    fetchData();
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
    const annuelRow = {
      annee: selectedYear,
      mois: 0,
      tjm_cible: 0,
      ca_cible: parseFloat(objectifCaAnnuel) || 0,
      jours_cibles: 0,
    };
    const { error: err } = await createClient()
      .from("objectifs")
      .upsert([annuelRow, ...monthlyRows], { onConflict: "annee,mois" });
    if (err) toast.error("Erreur de sauvegarde", { description: err.message });
    else toast.success("Objectifs sauvegardés");
    setSaving(false);
  }

  const totalMensuel = useMemo(
    () => objectifs.reduce((sum, o) => sum + (parseFloat(o.ca_cible) || 0), 0),
    [objectifs]
  );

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
  const ecartAnnuel = totalMensuel - objectifAnnuelNum;
  const estEquilibre = objectifAnnuelNum > 0 && Math.abs(ecartAnnuel) < 1;

  const joursCiblesTotal = objectifs.reduce((s, o) => s + computeJours(o.ca_cible, o.tjm_cible), 0);
  const tjmMoyen = joursCiblesTotal > 0 ? totalMensuel / joursCiblesTotal : 0;

  // Salaire net cible : CA annuel après URSSAF et impôts, ramené au mois (même logique que le Dashboard)
  const tauxUrssaf = parseFloat(parametres.find((p) => p.cle === "taux_urssaf")?.valeur ?? "") || 0;
  const tauxImpots = parseFloat(parametres.find((p) => p.cle === "taux_impots")?.valeur ?? "") || 0;
  const salaireNetCible = (objectifAnnuelNum * (1 - tauxUrssaf - tauxImpots)) / 12;

  const pageActions = [
    { label: saving ? "Enregistrement…" : "Sauvegarder", onSelect: saveObjectifs },
  ];

  const yearFilter = (
    <Select
      value={String(selectedYear)}
      items={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
      onValueChange={(v) => setSelectedYear(Number(v))}
    >
      <SelectTrigger className="w-36" aria-label="Année">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {YEARS.map((y) => (
          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
        ))}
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

  return (
    <>
      <PageHeader
        title="Objectifs"
        filters={yearFilter}
        filtersSummary={String(selectedYear)}
        actions={pageActions}
      />

      <div className="flex flex-col gap-6">
        <KpiGrid>
          <KpiCard label="CA cible" value={formatEuro(objectifAnnuelNum)} footer={<span>Objectif annuel {selectedYear}</span>} />
          <KpiCard label="Jours cibles" value={`${Math.round(joursCiblesTotal * 10) / 10} j`} footer={<span>CA ÷ TJM, sur 12 mois</span>} />
          <KpiCard label="TJM cible moyen" value={tjmMoyen > 0 ? formatEuro(tjmMoyen) : "—"} footer={<span>Pondéré par les mois</span>} />
          <KpiCard
            label="Salaire net cible"
            value={objectifAnnuelNum > 0 ? formatEuro(salaireNetCible) : "—"}
            footer={<span>Par mois, après URSSAF et impôts</span>}
          />
        </KpiGrid>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="size-4" aria-hidden />
              Objectif CA annuel {selectedYear}
            </CardTitle>
            <CardDescription>Définissez l&apos;objectif annuel, puis répartissez-le sur 12 mois.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  step="1000"
                  className="w-full sm:w-48"
                  aria-label="Objectif CA annuel"
                  placeholder="Ex : 60000"
                  value={objectifCaAnnuel}
                  onChange={(e) => setObjectifCaAnnuel(e.target.value)}
                  onBlur={handleAnnuelBlur}
                />
              </div>
              <Button variant="outline" onClick={repartirSurDouzeMois}>Répartir sur 12 mois</Button>
            </div>

            {objectifAnnuelNum > 0 ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Total mensuel : {formatEuro(totalMensuel)}</span>
                {estEquilibre ? (
                  <span className="flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-3.5" aria-hidden /> Équilibré
                  </span>
                ) : (
                  <span className="text-warning">
                    Écart : {ecartAnnuel >= 0 ? "+" : ""}{formatEuro(ecartAnnuel)} — ajustez les mois pour équilibrer
                  </span>
                )}
              </div>
            ) : (
              <EmptyState title="Pas encore d'objectif" description="Saisissez un objectif annuel pour calculer la répartition." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Détail mensuel</CardTitle>
            <CardDescription>Les jours cibles se calculent automatiquement (CA ÷ TJM).</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Bureau : tableau */}
            <div className="hidden overflow-hidden rounded-xl border border-border desk:block">
              <table className="w-full text-sm">
                <thead className="bg-secondary text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-normal">Mois</th>
                    <th className="px-4 py-3 font-normal">TJM cible</th>
                    <th className="px-4 py-3 font-normal">CA cible</th>
                    <th className="px-4 py-3 text-right font-normal">Jours cibles</th>
                    <th className="px-4 py-3 text-right font-normal">CA réalisé</th>
                    <th className="px-4 py-3 text-right font-normal">Écart</th>
                  </tr>
                </thead>
                <tbody>
                  {objectifs.map((o, i) => {
                    const jours = computeJours(o.ca_cible, o.tjm_cible);
                    const ca = parseFloat(o.ca_cible) || 0;
                    const realise = caRealiseParMois[o.mois] ?? 0;
                    const ecart = realise - ca;
                    return (
                      <tr key={o.mois} className="border-t border-border">
                        <td className="px-4 py-2 font-medium">{MOIS_LABELS[o.mois - 1]}</td>
                        <td className="px-4 py-2">
                          <Input type="number" min="0" step="10" className="w-28" aria-label={`TJM cible ${MOIS_LABELS[o.mois - 1]}`} value={o.tjm_cible} onChange={(e) => updateObjectif(i, "tjm_cible", e.target.value)} />
                        </td>
                        <td className="px-4 py-2">
                          <Input type="number" min="0" step="100" className="w-32" aria-label={`CA cible ${MOIS_LABELS[o.mois - 1]}`} value={o.ca_cible} onChange={(e) => updateObjectif(i, "ca_cible", e.target.value)} />
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">{jours > 0 ? `${jours} j` : "—"}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{formatEuro(realise)}</td>
                        <td className={cn("px-4 py-2 text-right tabular-nums", ca > 0 && (ecart >= 0 ? "text-success" : "text-destructive"))}>
                          {ca > 0 ? `${ecart >= 0 ? "+" : ""}${formatEuro(ecart)}` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-border font-medium">
                  <tr>
                    <td className="px-4 py-3">Total</td>
                    <td />
                    <td className="px-4 py-3 tabular-nums">{formatEuro(totalMensuel)}</td>
                    <td />
                    <td className="px-4 py-3 text-right tabular-nums">{formatEuro(Object.values(caRealiseParMois).reduce((s, v) => s + v, 0))}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile et tablette : une carte par mois */}
            <ul className="flex flex-col gap-3 desk:hidden">
              {objectifs.map((o, i) => {
                const jours = computeJours(o.ca_cible, o.tjm_cible);
                const ca = parseFloat(o.ca_cible) || 0;
                const realise = caRealiseParMois[o.mois] ?? 0;
                const ecart = realise - ca;
                return (
                  <li key={o.mois} className="flex flex-col gap-3 rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-heading font-medium">{MOIS_LABELS[o.mois - 1]}</span>
                      <span className="text-sm tabular-nums text-muted-foreground">{jours > 0 ? `${jours} j` : "—"}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="text-muted-foreground">CA cible (€)</span>
                        <Input type="number" min="0" step="100" value={o.ca_cible} onChange={(e) => updateObjectif(i, "ca_cible", e.target.value)} />
                      </label>
                      <label className="flex flex-col gap-1.5 text-sm">
                        <span className="text-muted-foreground">TJM cible (€)</span>
                        <Input type="number" min="0" step="10" value={o.tjm_cible} onChange={(e) => updateObjectif(i, "tjm_cible", e.target.value)} />
                      </label>
                    </div>
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <dt className="text-muted-foreground">Réalisé</dt>
                      <dd className="text-right tabular-nums">{formatEuro(realise)}</dd>
                      <dt className="text-muted-foreground">Écart</dt>
                      <dd className={cn("text-right tabular-nums", ca > 0 && (ecart >= 0 ? "text-success" : "text-destructive"))}>
                        {ca > 0 ? `${ecart >= 0 ? "+" : ""}${formatEuro(ecart)}` : "—"}
                      </dd>
                    </dl>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
