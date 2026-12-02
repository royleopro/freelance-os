"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Parametre } from "@/lib/types";
import { formatEuro } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states";
import QontoPage from "./qonto/page";
import ImportPage from "./import/page";
import { PageHeader } from "@/components/layout/page-header";
import { toast } from "sonner";
import { Download, RefreshCw, Upload } from "lucide-react";

interface FinanceForm {
  taux_urssaf: string;
  taux_impots: string;
  objectif_net_mensuel: string;
  frais_mensuels_fixes: string;
  solde_compte_pro: string;
}

const BACKUP_LS_KEY = "freelance-os-last-backup";

function getParam(params: Parametre[], cle: string, fallback: string): string {
  return params.find((p) => p.cle === cle)?.valeur ?? fallback;
}

function pourcent(valeur: string) {
  const n = parseFloat(valeur);
  return Number.isFinite(n) ? `${(n * 100).toFixed(1)} %` : "—";
}

export default function ParametresPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingFinance, setSavingFinance] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [finance, setFinance] = useState<FinanceForm>({
    taux_urssaf: "0.256",
    taux_impots: "0.02",
    objectif_net_mensuel: "2000",
    frais_mensuels_fixes: "131.67",
    solde_compte_pro: "0",
  });

  const fetchData = useCallback(async () => {
    try {
      const { data, error: fetchError } = await createClient().from("parametres").select("*");
      if (fetchError) {
        setError("Impossible de charger les paramètres.");
        toast.error("Erreur de chargement", { description: fetchError.message });
        return;
      }
      const params = (data as Parametre[]) ?? [];
      setFinance({
        taux_urssaf: getParam(params, "taux_urssaf", "0.256"),
        taux_impots: getParam(params, "taux_impots", "0.02"),
        objectif_net_mensuel: getParam(params, "objectif_net_mensuel", "2000"),
        frais_mensuels_fixes: getParam(params, "frais_mensuels_fixes", "131.67"),
        solde_compte_pro: getParam(params, "solde_compte_pro", "0"),
      });
      setError(null);
    } catch {
      setError("Impossible de charger les paramètres.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    setLastBackup(localStorage.getItem(BACKUP_LS_KEY));
  }, [fetchData]);

  async function handleDownloadBackup() {
    setDownloading(true);
    try {
      const res = await fetch("/api/backup");
      if (!res.ok) throw new Error("Erreur serveur");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `freelance-os-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      const now = new Date().toISOString();
      localStorage.setItem(BACKUP_LS_KEY, now);
      setLastBackup(now);
      toast.success("Sauvegarde téléchargée");
    } catch {
      toast.error("Erreur", { description: "Impossible de télécharger la sauvegarde." });
    } finally {
      setDownloading(false);
    }
  }

  async function saveFinance() {
    setSavingFinance(true);
    const supabase = createClient();
    const entries = Object.entries(finance) as [keyof FinanceForm, string][];
    const results = await Promise.all(
      entries.map(([cle, valeur]) =>
        supabase.from("parametres").upsert({ cle, valeur, updated_at: new Date().toISOString() })
      )
    );
    setSavingFinance(false);
    if (results.some((r) => r.error)) toast.error("Erreur", { description: "Certains paramètres n'ont pas été sauvegardés." });
    else toast.success("Paramètres financiers sauvegardés");
  }

  if (error) {
    return (
      <>
        <PageHeader title="Paramètres" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />
      </>
    );
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Paramètres" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-72 rounded-lg" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Paramètres" />

      <Tabs defaultValue="fiscalite">
        <TabsList>
          <TabsTrigger value="fiscalite">Fiscalité</TabsTrigger>
          <TabsTrigger value="qonto">Qonto</TabsTrigger>
          <TabsTrigger value="integrations">Intégrations</TabsTrigger>
          <TabsTrigger value="donnees">Données</TabsTrigger>
        </TabsList>

        <TabsContent value="fiscalite" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Taux</CardTitle>
              <CardDescription>Ils alimentent le Dashboard, la Trésorerie, les Statistiques et le simulateur URSSAF.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="taux_urssaf">Taux URSSAF</Label>
                  <div className="relative"><Input id="taux_urssaf" type="number" min="0" max="100" step="0.1" className="pr-8" value={finance.taux_urssaf === "" ? "" : String(Math.round(parseFloat(finance.taux_urssaf) * 1000) / 10)} onChange={(e) => setFinance((p) => ({ ...p, taux_urssaf: e.target.value === "" ? "" : String(parseFloat(e.target.value) / 100) }))} /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">%</span></div>
                  <p className="text-xs text-muted-foreground">Appliqué au CA encaissé pour estimer la provision de cotisations.</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="taux_impots">Taux impôts</Label>
                  <div className="relative"><Input id="taux_impots" type="number" min="0" max="100" step="0.1" className="pr-8" value={finance.taux_impots === "" ? "" : String(Math.round(parseFloat(finance.taux_impots) * 1000) / 10)} onChange={(e) => setFinance((p) => ({ ...p, taux_impots: e.target.value === "" ? "" : String(parseFloat(e.target.value) / 100) }))} /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">%</span></div>
                  <p className="text-xs text-muted-foreground">Taux du versement libératoire, appliqué aux années réglées en versement libératoire ci-dessous.</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="objectif_net_mensuel">Objectif net mensuel (€)</Label>
                  <Input id="objectif_net_mensuel" type="number" min="0" step="1" value={finance.objectif_net_mensuel} onChange={(e) => setFinance((p) => ({ ...p, objectif_net_mensuel: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Frais mensuels fixes</Label>
                  <div className="flex h-10 items-center rounded-lg border border-input bg-secondary px-3 text-sm tabular-nums text-muted-foreground">
                    {formatEuro(parseFloat(finance.frais_mensuels_fixes) || 0, { decimales: true })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Calculés depuis les <Link href="/tresorerie" className="underline hover:text-foreground">abonnements</Link>
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="solde_compte_pro">Solde compte pro (€)</Label>
                  <Input id="solde_compte_pro" type="number" step="0.01" value={finance.solde_compte_pro} onChange={(e) => setFinance((p) => ({ ...p, solde_compte_pro: e.target.value }))} />
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={saveFinance} disabled={savingFinance}>
                  {savingFinance ? "Enregistrement…" : "Sauvegarder"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qonto" className="mt-4 flex flex-col gap-4">
          <QontoPage embedded />
        </TabsContent>

        <TabsContent value="integrations" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Google Agenda</CardTitle>
              <CardDescription>
                Phase B du calendrier : lecture des événements (informatif) et blocage des jours en présentiel.
                La connexion sera ajoutée après validation de la méthode.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">Non connecté</span>
              <Button disabled>Connecter Google Agenda</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="donnees" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Sauvegarde</CardTitle>
              <CardDescription>Exporte toutes tes données (projets, devis, heures, paiements, paramètres) dans un fichier JSON.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button onClick={handleDownloadBackup} disabled={downloading} className="self-start">
                <Download /> {downloading ? "Téléchargement…" : "Télécharger une sauvegarde"}
              </Button>
              <p className="text-sm text-muted-foreground">
                {lastBackup
                  ? `Dernière sauvegarde : ${new Date(lastBackup).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}`
                  : "Aucune sauvegarde effectuée."}
              </p>
            </CardContent>
          </Card>
          <ImportPage embedded />
        </TabsContent>
      </Tabs>
    </>
  );
}
