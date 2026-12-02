"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Parametre, TransactionCA } from "@/lib/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Calculator, AlertCircle, Landmark, Receipt } from "lucide-react";
import { toast } from "sonner";

const MOIS_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const fmt = (n: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);

function getParam(params: Parametre[], cle: string): number | null {
  const p = params.find((p) => p.cle === cle);
  if (!p) return null;
  const v = parseFloat(p.valeur);
  return isNaN(v) ? null : v;
}

export default function SimulateurPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [montantBrut, setMontantBrut] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      const [paramsRes, txRes] = await Promise.all([
        supabase.from("parametres").select("*"),
        supabase
          .from("transactions_ca")
          .select("*")
          .eq("statut", "paye")
          .order("date", { ascending: false }),
      ]);

      if (paramsRes.error || txRes.error) {
        setError("Impossible de charger les données.");
        toast.error("Erreur de chargement");
        return;
      }

      setParametres((paramsRes.data as Parametre[]) ?? []);
      setTransactions((txRes.data as TransactionCA[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger les données.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const tauxUrssaf = getParam(parametres, "taux_urssaf");
  const tauxImpots = getParam(parametres, "taux_impots");
  const hasTaux = tauxUrssaf !== null && tauxImpots !== null;

  // ─── Simulateur ─────────────────────────────────────
  const simulation = useMemo(() => {
    const brut = parseFloat(montantBrut) || 0;
    if (brut <= 0 || !hasTaux) return null;
    const urssaf = brut * tauxUrssaf;
    const impots = brut * tauxImpots;
    const net = brut - urssaf - impots;
    return {
      brut,
      urssaf,
      impots,
      net,
      pctNet: (net / brut) * 100,
      pctUrssaf: (urssaf / brut) * 100,
      pctImpots: (impots / brut) * 100,
    };
  }, [montantBrut, hasTaux, tauxUrssaf, tauxImpots]);

  // ─── URSSAF + Impôts par mois ──────────────────────
  const urssafParMois = useMemo(() => {
    if (!hasTaux) return [];
    const now = new Date();
    const mois: {
      annee: number;
      mois: number;
      ca: number;
      urssaf: number;
      impots: number;
    }[] = [];

    // 3 derniers mois + mois en cours = 4 mois
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const annee = d.getFullYear();
      const moisIdx = d.getMonth();
      const debut = `${annee}-${String(moisIdx + 1).padStart(2, "0")}-01`;
      const fin = new Date(annee, moisIdx + 1, 0);
      const finStr = `${annee}-${String(moisIdx + 1).padStart(2, "0")}-${String(fin.getDate()).padStart(2, "0")}`;

      const ca = transactions
        .filter((t) => {
          const dp = t.date_paiement ?? t.date;
          return dp >= debut && dp <= finStr;
        })
        .reduce((sum, t) => sum + Number(t.montant), 0);

      mois.push({
        annee,
        mois: moisIdx,
        ca,
        urssaf: ca * tauxUrssaf,
        impots: ca * tauxImpots,
      });
    }
    return mois;
  }, [transactions, hasTaux, tauxUrssaf, tauxImpots]);

  const moisEnCours = urssafParMois[urssafParMois.length - 1];
  const historique = urssafParMois.slice(0, -1).reverse();

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <AlertCircle className="size-10 text-destructive" />
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!hasTaux) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-heading">Simulateur</h1>
          <p className="text-[var(--muted-foreground)]">
            Calcule tes charges URSSAF et impôts.
          </p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <AlertCircle className="size-8 text-[var(--muted-foreground)]" />
            <p className="text-sm text-[var(--muted-foreground)]">
              Les taux URSSAF et impôts ne sont pas configurés.
            </p>
            <Link
              href="/parametres"
              className="text-sm font-medium text-brand-accent hover:underline"
            >
              Configurer dans Paramètres
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-heading">Simulateur</h1>
        <p className="text-[var(--muted-foreground)]">
          Calcule tes charges et ton net à partir d&apos;un montant brut.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ═══ Simulateur de revenu net ═══ */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="size-4" />
              Simulateur revenu net
            </CardTitle>
            <CardDescription>
              URSSAF {(tauxUrssaf * 100).toFixed(1)}% • Impôts{" "}
              {(tauxImpots * 100).toFixed(1)}%
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs text-[var(--muted-foreground)] mb-1.5 block">
                Montant brut (€)
              </label>
              <Input
                type="number"
                min="0"
                step="100"
                placeholder="Ex: 5000"
                value={montantBrut}
                onChange={(e) => setMontantBrut(e.target.value)}
                className="text-lg"
                autoFocus
              />
            </div>

            {simulation ? (
              <>
                {/* Barre stackée */}
                <div className="space-y-2">
                  <div className="h-3 w-full rounded-full bg-[var(--brand-surface-hover)] overflow-hidden flex">
                    <div
                      className="h-full"
                      style={{
                        width: `${simulation.pctNet}%`,
                        backgroundColor: "var(--brand-accent)",
                      }}
                    />
                    <div
                      className="h-full"
                      style={{
                        width: `${simulation.pctUrssaf}%`,
                        backgroundColor: "amber-500",
                      }}
                    />
                    <div
                      className="h-full"
                      style={{
                        width: `${simulation.pctImpots}%`,
                        backgroundColor: "var(--destructive)",
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="size-2 rounded-full"
                        style={{ backgroundColor: "var(--brand-accent)" }}
                      />
                      <span className="text-[var(--muted-foreground)]">Net</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="size-2 rounded-full"
                        style={{ backgroundColor: "amber-500" }}
                      />
                      <span className="text-[var(--muted-foreground)]">URSSAF</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="size-2 rounded-full"
                        style={{ backgroundColor: "var(--destructive)" }}
                      />
                      <span className="text-[var(--muted-foreground)]">Impôts</span>
                    </div>
                  </div>
                </div>

                {/* Détail */}
                <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--brand-surface-hover)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">Brut</span>
                    <span className="text-sm font-medium text-foreground">
                      {fmt(simulation.brut)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">
                      URSSAF ({(tauxUrssaf * 100).toFixed(1)}%)
                    </span>
                    <span
                      className="text-sm font-medium"
                      style={{ color: "amber-500" }}
                    >
                      −{fmt(simulation.urssaf)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--muted-foreground)]">
                      Impôts ({(tauxImpots * 100).toFixed(1)}%)
                    </span>
                    <span
                      className="text-sm font-medium"
                      style={{ color: "var(--destructive)" }}
                    >
                      −{fmt(simulation.impots)}
                    </span>
                  </div>
                  <div className="h-px bg-[var(--border)] my-1" />
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">Net</span>
                    <span
                      className="text-lg font-bold"
                      style={{ color: "var(--brand-accent)" }}
                    >
                      {fmt(simulation.net)}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-[var(--muted-foreground)] text-center py-8">
                Entre un montant brut pour voir la répartition
              </p>
            )}
          </CardContent>
        </Card>

        {/* ═══ URSSAF + Impôts à déclarer ═══ */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="size-4" />
              URSSAF & impôts à déclarer
            </CardTitle>
            <CardDescription>
              Basé sur le CA encaissé du mois
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Mois en cours */}
            {moisEnCours && (
              <div className="rounded-lg border border-[emerald-500/10] bg-[emerald-500/5] p-4">
                <p className="text-xs text-[var(--muted-foreground)] mb-3">
                  {MOIS_LABELS[moisEnCours.mois]} {moisEnCours.annee} (en cours)
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] text-[var(--muted-foreground)] mb-0.5">
                      URSSAF ({(tauxUrssaf * 100).toFixed(1)}%)
                    </p>
                    <p
                      className="text-2xl font-bold"
                      style={{ color: "amber-500" }}
                    >
                      {fmt(moisEnCours.urssaf)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--muted-foreground)] mb-0.5">
                      Impôts ({(tauxImpots * 100).toFixed(1)}%)
                    </p>
                    <p
                      className="text-2xl font-bold"
                      style={{ color: "var(--destructive)" }}
                    >
                      {fmt(moisEnCours.impots)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-3">
                  Basé sur {fmt(moisEnCours.ca)} de CA encaissé
                </p>
              </div>
            )}

            {/* Historique 3 derniers mois */}
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)] mb-2">
                3 derniers mois
              </p>
              <div className="space-y-1">
                {historique.map((m) => (
                  <div
                    key={`${m.annee}-${m.mois}`}
                    className="flex items-center justify-between rounded-md border border-[white/5] bg-[var(--brand-surface-hover)] px-3 py-2"
                  >
                    <div>
                      <p className="text-sm text-foreground">
                        {MOIS_LABELS[m.mois]} {m.annee}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {fmt(m.ca)} de CA
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <Landmark className="size-3.5 text-[var(--muted-foreground)]" />
                        <span
                          className="text-sm font-medium"
                          style={{ color: "amber-500" }}
                        >
                          {fmt(m.urssaf)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Receipt className="size-3.5 text-[var(--muted-foreground)]" />
                        <span
                          className="text-sm font-medium"
                          style={{ color: "var(--destructive)" }}
                        >
                          {fmt(m.impots)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
