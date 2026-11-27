"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Abonnement, Provision, TransactionCA, Parametre } from "@/lib/types";
import { formatEuro, formatMinutes } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Area, AreaChart, Cell, CartesianGrid, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Landmark, Plus, RefreshCw, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { EmptyState, ErrorState } from "@/components/states";
import { SidePanel } from "@/components/side-panel";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DatePicker } from "@/components/date-picker";
import { Segmented } from "@/components/segmented";
import { DetailDialog } from "@/components/detail-dialog";
import { Eye } from "lucide-react";

const CATEGORIES = [
  "Outils design", "Dev & code", "Marketing", "Compta", "Bureau", "Assurance",
  "Mutuelle", "Logiciel", "IA", "Ressources design", "Divers",
];

const MOIS_LABELS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const MOIS_FULL = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];
const PROJECTION_HORIZON = 6;
const CHART_HORIZON = 12;

function coutMensuel(abo: Abonnement): number {
  if (!abo.actif) return 0;
  return abo.periodicite === "annuel" ? abo.montant / 12 : abo.montant;
}

interface ProjectionPoint {
  label: string;
  soldeDebut: number;
  caAttendu: number;
  frais: number;
  provisionsMonth: number;
  urssaf: number;
  salaire: number;
  soldeFin: number;
  isCurrentMonth?: boolean;
}

/** Formulaire abonnement (création) — panneau latéral. */
function AbonnementForm({ onSaved }: { onSaved: (abo: Abonnement) => void }) {
  const [nom, setNom] = useState("");
  const [montant, setMontant] = useState("");
  const [periodicite, setPeriodicite] = useState<"mensuel" | "annuel">("mensuel");
  const [categorie, setCategorie] = useState("Divers");
  const [saving, setSaving] = useState(false);
  const canSubmit = nom.trim() !== "" && parseFloat(montant) > 0 && !saving;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    const { data, error } = await createClient()
      .from("abonnements")
      .insert({ nom: nom.trim(), montant: parseFloat(montant), periodicite, categorie, actif: true })
      .select()
      .single();
    setSaving(false);
    if (error) toast.error("Erreur lors de l'ajout");
    else onSaved(data as Abonnement);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="abo-nom">Nom</Label>
        <Input id="abo-nom" value={nom} onChange={(e) => setNom(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="abo-montant">Montant (€)</Label>
          <Input id="abo-montant" type="number" inputMode="decimal" min={0} step="0.01" value={montant} onChange={(e) => setMontant(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="abo-periodicite">Périodicité</Label>
          <Select value={periodicite} items={[{ value: "mensuel", label: "Mensuel" }, { value: "annuel", label: "Annuel" }]} onValueChange={(v) => setPeriodicite((v ?? "mensuel") as "mensuel" | "annuel")}>
            <SelectTrigger id="abo-periodicite" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="mensuel">Mensuel</SelectItem>
              <SelectItem value="annuel">Annuel</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="abo-categorie">Catégorie</Label>
        <Select value={categorie} items={CATEGORIES.map((c) => ({ value: c, label: c }))} onValueChange={(v) => setCategorie(v ?? "Divers")}>
          <SelectTrigger id="abo-categorie" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={!canSubmit}>{saving ? "Enregistrement…" : "Ajouter l'abonnement"}</Button>
      </div>
    </form>
  );
}

/** Formulaire provision (création) — panneau latéral. */
function ProvisionForm({ onSaved }: { onSaved: (p: Provision) => void }) {
  const [libelle, setLibelle] = useState("");
  const [montant, setMontant] = useState("");
  const [type, setType] = useState<Provision["type"]>("prelevement");
  const [datePrevue, setDatePrevue] = useState("");
  const [saving, setSaving] = useState(false);
  const canSubmit = libelle.trim() !== "" && parseFloat(montant) > 0 && !saving;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    const { data, error } = await createClient()
      .from("provisions")
      .insert({ libelle: libelle.trim(), montant: parseFloat(montant), type, date_prevue: datePrevue || null })
      .select()
      .single();
    setSaving(false);
    if (error) toast.error("Erreur lors de l'ajout");
    else onSaved(data as Provision);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prov-libelle">Libellé</Label>
        <Input id="prov-libelle" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prov-montant">Montant (€)</Label>
          <Input id="prov-montant" type="number" inputMode="decimal" min={0} step="0.01" value={montant} onChange={(e) => setMontant(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prov-type">Type</Label>
          <Select value={type} items={[{ value: "prelevement", label: "Prélèvement" }, { value: "depense", label: "Dépense" }, { value: "autre", label: "Autre" }]} onValueChange={(v) => setType((v ?? "prelevement") as Provision["type"])}>
            <SelectTrigger id="prov-type" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="prelevement">Prélèvement</SelectItem>
              <SelectItem value="depense">Dépense</SelectItem>
              <SelectItem value="autre">Autre</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="prov-date">Date prévue</Label>
        <DatePicker id="prov-date" value={datePrevue} onChange={setDatePrevue} placeholder="Optionnel" />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={!canSubmit}>{saving ? "Enregistrement…" : "Ajouter la provision"}</Button>
      </div>
    </form>
  );
}

export default function TresoreriePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abonnements, setAbonnements] = useState<Abonnement[]>([]);
  const [provisions, setProvisions] = useState<Provision[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [salaireMensuel, setSalaireMensuel] = useState("");
  const [inclureCA, setInclureCA] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [panel, setPanel] = useState<null | "abo" | "prov">(null);
  const [deleteAbo, setDeleteAbo] = useState<Abonnement | null>(null);
  const [deleteProv, setDeleteProv] = useState<Provision | null>(null);
  const [projetNoms, setProjetNoms] = useState<Record<string, string>>({});
  const [encProjet, setEncProjet] = useState("tous");
  const [encFiltre, setEncFiltre] = useState<"tous" | "retard" | "facture" | "signe">("tous");
  const [dialogAbos, setDialogAbos] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      const projRes = await supabase.from("projets").select("id, nom");
      setProjetNoms(Object.fromEntries(((projRes.data as { id: string; nom: string }[]) ?? []).map((p) => [p.id, p.nom])));
      const [aboRes, provRes, txRes, paramRes] = await Promise.all([
        supabase.from("abonnements").select("*").order("created_at", { ascending: true }),
        supabase.from("provisions").select("*").order("date_prevue", { ascending: true }),
        supabase.from("transactions_ca").select("*"),
        supabase.from("parametres").select("*"),
      ]);
      const firstError = aboRes.error || provRes.error || txRes.error || paramRes.error;
      if (firstError) {
        setError("Impossible de charger la trésorerie.");
        return;
      }
      setAbonnements((aboRes.data as Abonnement[]) ?? []);
      setProvisions((provRes.data as Provision[]) ?? []);
      setTransactions((txRes.data as TransactionCA[]) ?? []);
      setParametres((paramRes.data as Parametre[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger la trésorerie.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const syncFraisMensuels = useCallback(async (abos: Abonnement[]) => {
    const total = abos.reduce((sum, a) => sum + coutMensuel(a), 0);
    await createClient().from("parametres").upsert({
      cle: "frais_mensuels_fixes",
      valeur: String(Math.round(total * 100) / 100),
      updated_at: new Date().toISOString(),
    });
  }, []);

  async function updateAboField(id: string, field: "actif", value: boolean) {
    const { error } = await createClient().from("abonnements").update({ [field]: value }).eq("id", id);
    if (error) {
      toast.error("Erreur de sauvegarde");
      return;
    }
    const updated = abonnements.map((a) => (a.id === id ? { ...a, [field]: value } : a));
    setAbonnements(updated);
    await syncFraisMensuels(updated);
  }

  async function confirmDeleteAbo() {
    if (!deleteAbo) return;
    const { error } = await createClient().from("abonnements").delete().eq("id", deleteAbo.id);
    if (error) toast.error("Erreur de suppression");
    else {
      const updated = abonnements.filter((a) => a.id !== deleteAbo.id);
      setAbonnements(updated);
      await syncFraisMensuels(updated);
      toast.success("Abonnement supprimé");
    }
    setDeleteAbo(null);
  }

  async function confirmDeleteProv() {
    if (!deleteProv) return;
    const { error } = await createClient().from("provisions").delete().eq("id", deleteProv.id);
    if (error) toast.error("Erreur de suppression");
    else {
      setProvisions((prev) => prev.filter((p) => p.id !== deleteProv.id));
      toast.success("Provision supprimée");
    }
    setDeleteProv(null);
  }

  async function handleSyncQonto() {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/qonto/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSyncMessage({ type: "error", text: data?.error ?? "Erreur de synchronisation" });
        return;
      }
      await fetchData();
      const solde = typeof data.solde?.solde_euros === "number" ? data.solde.solde_euros : null;
      const dateLabel = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
      setSyncMessage({
        type: "success",
        text: solde != null ? `Solde mis à jour : ${formatEuro(solde)} au ${dateLabel}` : `Synchronisation réussie au ${dateLabel}`,
      });
    } catch {
      setSyncMessage({ type: "error", text: "Erreur réseau" });
    } finally {
      setSyncing(false);
    }
  }

  // ───── Abonnements ─────
  const totalMensuel = abonnements.reduce((sum, a) => sum + coutMensuel(a), 0);

  const categories = useMemo(() => {
    const acc: Record<string, number> = {};
    for (const a of abonnements) {
      if (!a.actif) continue;
      const cat = a.categorie || "Divers";
      acc[cat] = (acc[cat] || 0) + coutMensuel(a);
    }
    return Object.entries(acc)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value, percent: totalMensuel > 0 ? value / totalMensuel : 0 }));
  }, [abonnements, totalMensuel]);

  // ───── Projection (logique existante, inchangée) ─────
  const getParam = useCallback(
    (cle: string): string => parametres.find((p) => p.cle === cle)?.valeur ?? "0",
    [parametres]
  );

  const calculerProjection = useCallback(
    (salaire: number, horizon: number): ProjectionPoint[] => {
      const soldeDepart = parseFloat(getParam("solde_compte_pro")) || 0;
      const fraisMensuels = totalMensuel;
      const tauxUrssaf = parseFloat(getParam("taux_urssaf")) || 0.256;
      const now = new Date();
      const months: ProjectionPoint[] = [];

      const moisCourantNum = now.getMonth();
      const anneeCourante = now.getFullYear();
      const txCourantes = transactions.filter((tx) => {
        const dp = tx.date_paiement ?? tx.date;
        if (!dp) return false;
        const d = new Date(dp);
        return d.getMonth() === moisCourantNum && d.getFullYear() === anneeCourante;
      });
      const statutsCAcourant = inclureCA ? ["signe", "en_attente"] : [];
      const caCourant = txCourantes.filter((tx) => statutsCAcourant.includes(tx.statut)).reduce((s, tx) => s + tx.montant, 0);
      const cazPayeCourant = txCourantes.filter((tx) => tx.statut === "paye").reduce((s, tx) => s + tx.montant, 0);
      const provisionsCourant = provisions
        .filter((p) => {
          if (!p.date_prevue) return false;
          const d = new Date(p.date_prevue);
          return d.getMonth() === moisCourantNum && d.getFullYear() === anneeCourante;
        })
        .reduce((s, p) => s + p.montant, 0);
      const urssafCourant = (cazPayeCourant + caCourant) * tauxUrssaf;
      const soldeFinCourant = soldeDepart - fraisMensuels - provisionsCourant - urssafCourant + caCourant;

      months.push({
        label: `Fin ${MOIS_LABELS[moisCourantNum]}`,
        soldeDebut: soldeDepart,
        caAttendu: caCourant,
        frais: fraisMensuels,
        provisionsMonth: provisionsCourant,
        urssaf: urssafCourant,
        salaire: 0,
        soldeFin: soldeFinCourant,
        isCurrentMonth: true,
      });

      let soldeCourant = soldeFinCourant;
      for (let i = 1; i <= horizon; i++) {
        const moisDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
        const moisNum = moisDate.getMonth();
        const annee = moisDate.getFullYear();
        const soldeDebut = soldeCourant;
        const txDuMois = transactions.filter((tx) => {
          const dp = tx.date_paiement ?? tx.date;
          if (!dp) return false;
          const d = new Date(dp);
          return d.getMonth() === moisNum && d.getFullYear() === annee;
        });
        const statutsCA = inclureCA ? ["signe", "en_attente", "paye"] : ["paye"];
        const caAttendu = txDuMois.filter((tx) => statutsCA.includes(tx.statut)).reduce((s, tx) => s + tx.montant, 0);
        const provisionsMonth = provisions
          .filter((p) => {
            if (!p.date_prevue) return false;
            const d = new Date(p.date_prevue);
            return d.getMonth() === moisNum && d.getFullYear() === annee;
          })
          .reduce((s, p) => s + p.montant, 0);
        const urssaf = caAttendu * tauxUrssaf;
        const soldeFin = soldeDebut + caAttendu - fraisMensuels - provisionsMonth - urssaf - salaire;
        months.push({ label: MOIS_LABELS[moisNum], soldeDebut, caAttendu, frais: fraisMensuels, provisionsMonth, urssaf, salaire, soldeFin });
        soldeCourant = soldeFin;
      }
      return months;
    },
    [transactions, provisions, parametres, getParam, totalMensuel, inclureCA]
  );

  const salaireSimuleNum = parseFloat(salaireMensuel) || 0;

  const projectionData = useMemo(() => calculerProjection(salaireSimuleNum, CHART_HORIZON), [calculerProjection, salaireSimuleNum]);

  const salaireMaxViable = useMemo(() => {
    const proj = calculerProjection(0, PROJECTION_HORIZON);
    return (proj[proj.length - 1]?.soldeFin ?? 0) / PROJECTION_HORIZON;
  }, [calculerProjection]);

  const moisFinLabel = useMemo(() => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + PROJECTION_HORIZON, 1);
    return `${MOIS_FULL[d.getMonth()]} ${d.getFullYear()}`;
  }, []);

  const objectifSignature = useMemo(() => {
    const tauxUrssaf = parseFloat(getParam("taux_urssaf")) || 0.256;
    const salaireInput = parseFloat(salaireMensuel) || 0;
    const salaire = salaireInput > 0 ? salaireInput : Math.max(0, salaireMaxViable);
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() + 7, 1);
    const endDate = new Date(now.getFullYear(), now.getMonth() + 13, 0, 23, 59, 59);
    const caDejaPrevu = inclureCA
      ? transactions
          .filter((tx) => {
            if (tx.statut !== "signe" && tx.statut !== "en_attente") return false;
            const dp = tx.date_paiement ?? tx.date;
            if (!dp) return false;
            const d = new Date(dp);
            return d >= startDate && d <= endDate;
          })
          .reduce((s, tx) => s + tx.montant, 0)
      : 0;
    const besoinsNets = salaire * 6 + totalMensuel * 6;
    const caTotalNecessaire = tauxUrssaf < 1 ? besoinsNets / (1 - tauxUrssaf) : besoinsNets;
    return { caASigner: Math.max(0, caTotalNecessaire - caDejaPrevu) };
  }, [transactions, parametres, salaireMensuel, salaireMaxViable, getParam, totalMensuel, inclureCA]);

  const soldeFinProjection = projectionData[PROJECTION_HORIZON]?.soldeFin ?? 0;
  const tresorerieInsuffisante = salaireMaxViable <= 0;
  const salaireDepasse = !tresorerieInsuffisante && salaireSimuleNum > 0 && salaireSimuleNum > salaireMaxViable;

  const categoriesFrais = useMemo(() => {
    const map = new Map<string, { name: string; value: number; noms: string[] }>();
    for (const a of abonnements) {
      if (!a.actif) continue;
      const nom = a.categorie || "Divers";
      const cur = map.get(nom) ?? { name: nom, value: 0, noms: [] };
      cur.value += coutMensuel(a);
      cur.noms.push(a.nom || "Sans nom");
      map.set(nom, cur);
    }
    return [...map.values()].sort((x, y) => y.value - x.value);
  }, [abonnements]);

  // ───── Encaissements à venir (paiements non payés, tous projets) ─────
  const aujourdhui = new Date().toISOString().split("T")[0];
  const encaissements = useMemo(
    () =>
      transactions
        .filter((t) => t.statut !== "paye")
        .map((t) => ({
          id: t.id,
          projet_id: t.projet_id,
          libelle: t.libelle,
          montant: t.montant,
          statut: t.statut,
          date: t.date_paiement ?? t.date,
          retard: t.statut !== "paye" && (t.date_paiement ?? t.date) < aujourdhui,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [transactions, aujourdhui]
  );
  const encFiltres = encaissements.filter((e) => {
    if (encProjet !== "tous" && e.projet_id !== encProjet) return false;
    if (encFiltre === "retard") return e.retard;
    if (encFiltre === "facture") return e.statut === "en_attente";
    if (encFiltre === "signe") return e.statut === "signe";
    return true;
  });
  const encProjets = [...new Set(encaissements.map((e) => e.projet_id))];

  async function avancerStatut(id: string, statut: string) {
    const suivant = statut === "signe" ? "en_attente" : "paye";
    const { error } = await createClient().from("transactions_ca").update({ statut: suivant }).eq("id", id);
    if (error) toast.error("Erreur", { description: "Impossible de changer le statut." });
    else {
      toast.success(suivant === "paye" ? "Paiement encaissé" : "Passé en facturé");
      fetchData();
    }
  }

  const pageActions = [
    { label: "Nouvel abonnement", icon: Plus, onSelect: () => setPanel("abo") },
    { label: "Nouvelle provision", icon: Plus, onSelect: () => setPanel("prov") },
    { label: syncing ? "Synchronisation…" : "Synchroniser Qonto", icon: RefreshCw, onSelect: handleSyncQonto },
  ];

  if (error) {
    return (
      <>
        <PageHeader title="Trésorerie" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />
      </>
    );
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Trésorerie" actions={pageActions} />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Trésorerie" actions={pageActions} />

      <div className="flex flex-col gap-6">
        {syncMessage && (
          <p role="status" className={syncMessage.type === "error" ? "text-sm text-destructive" : "text-sm text-success"}>
            {syncMessage.text}
          </p>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Scénario</CardTitle>
            <CardDescription>Simulez un salaire net et voyez s&apos;il tient sur {PROJECTION_HORIZON} mois.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid gap-4 md:grid-cols-[minmax(0,16rem)_1fr] md:items-end">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="salaire-simule">Salaire net mensuel simulé (€)</Label>
                <Input id="salaire-simule" type="number" inputMode="decimal" min={0} step="10" value={salaireMensuel} onChange={(e) => setSalaireMensuel(e.target.value)} placeholder={String(Math.max(0, Math.round(salaireMaxViable)))} />
              </div>
              <label className="flex h-10 items-center gap-3 text-sm">
                <Switch checked={inclureCA} onCheckedChange={(v) => setInclureCA(Boolean(v))} aria-label="Inclure le prévisionnel" />
                Inclure le prévisionnel (signé et en attente)
              </label>
            </div>

            <KpiGrid>
              <KpiCard label={`Salaire viable sur ${PROJECTION_HORIZON} mois`} value={<Amount value={Math.max(0, salaireMaxViable)} />} footer={<span>Jusqu&apos;à {moisFinLabel}</span>} />
              <KpiCard label="Solde projeté à 6 mois" value={<Amount value={soldeFinProjection} />} footer={<span>Avec le salaire simulé</span>} />
              <KpiCard label={`À signer d'ici ${PROJECTION_HORIZON} mois`} value={<Amount value={objectifSignature.caASigner} />} footer={<span>CA brut à générer sur les mois +7 à +12</span>} />
            </KpiGrid>

            {tresorerieInsuffisante && (
              <p className="text-sm text-destructive">La trésorerie ne couvre pas les frais fixes sur {PROJECTION_HORIZON} mois.</p>
            )}
            {salaireDepasse && (
              <p className="text-sm text-warning">Le salaire simulé dépasse le montant viable sur {PROJECTION_HORIZON} mois.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projection de trésorerie</CardTitle>
            <CardDescription>Solde fin de mois, {CHART_HORIZON} mois glissants</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectionData}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatEuro(Number(v))} width={90} />
                <ReferenceLine y={0} stroke="var(--destructive)" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }}
                  formatter={(value) => formatEuro(Number(value))}
                />
                <Area type="monotone" dataKey="soldeFin" name="Solde fin de mois" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
            <ul className="flex flex-wrap gap-2 px-6 pb-6 text-sm">
              <li className="rounded-lg bg-secondary px-3 py-1.5">Solde de départ <span className="font-mono tabular-nums"><Amount value={projectionData[0]?.soldeDebut ?? 0} /></span></li>
              {(() => {
                const bas = projectionData.reduce((m, p) => (p.soldeFin < m.soldeFin ? p : m), projectionData[0]);
                return <li className="rounded-lg bg-secondary px-3 py-1.5">Point bas <span className={cn("font-mono tabular-nums", (bas?.soldeFin ?? 0) < 0 && "text-destructive")}><Amount value={bas?.soldeFin ?? 0} /></span> en {bas?.label}</li>;
              })()}
              <li className="rounded-lg bg-secondary px-3 py-1.5">Solde dans 12 mois <span className={cn("font-mono tabular-nums", (projectionData[projectionData.length - 1]?.soldeFin ?? 0) < 0 && "text-destructive")}><Amount value={projectionData[projectionData.length - 1]?.soldeFin ?? 0} /></span></li>
            </ul>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="font-heading text-xl font-medium">Encaissements à venir</CardTitle>
              <CardDescription>{encaissements.length} paiement{encaissements.length > 1 ? "s" : ""} non payé{encaissements.length > 1 ? "s" : ""}, tous projets</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={encProjet} items={[{ value: "tous", label: "Tous les projets" }, ...encProjets.map((id) => ({ value: id, label: projetNoms[id] ?? "Projet" }))]} onValueChange={(v) => setEncProjet(v ?? "tous")}>
                <SelectTrigger aria-label="Projet" className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="tous">Tous les projets</SelectItem>
                  {encProjets.map((id) => <SelectItem key={id} value={id}>{projetNoms[id] ?? "Projet"}</SelectItem>)}
                </SelectContent>
              </Select>
              <Segmented label="Statut" value={encFiltre} onChange={setEncFiltre} options={[{ value: "tous", label: "Tous" }, { value: "retard", label: "En retard" }, { value: "facture", label: "Facturés" }, { value: "signe", label: "Signés" }]} />
            </div>
          </CardHeader>
          <CardContent>
            {encFiltres.length === 0 ? (
              <EmptyState title="Aucun encaissement à venir" description="Tous les paiements sont encaissés, ou aucun ne correspond aux filtres." />
            ) : (
              <div className="flex flex-col">
                {(() => {
                  const retard = encFiltres.filter((e) => e.retard);
                  const reste = encFiltres.filter((e) => !e.retard);
                  const groupes = new Map<string, typeof encFiltres>();
                  for (const e of reste) {
                    const cle = e.date.slice(0, 7);
                    groupes.set(cle, [...(groupes.get(cle) ?? []), e]);
                  }
                  const ligne = (e: (typeof encFiltres)[number]) => (
                    <li key={e.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                      <button
                        type="button"
                        onClick={() => avancerStatut(e.id, e.statut)}
                        aria-label={`Passer au statut suivant : ${e.statut === "signe" ? "facturé" : "encaissé"}`}
                        className={cn("inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", e.statut === "signe" ? "bg-warning/20 text-warning" : "bg-chart-2/20 text-chart-2")}
                      >
                        {e.statut === "signe" ? "Signé" : "Facturé"} <span aria-hidden>›</span>
                      </button>
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                        <span className="truncate">{projetNoms[e.projet_id] ?? "Projet"}</span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{e.libelle || "Paiement"}</span>
                        <span className="truncate text-xs text-muted-foreground">Hors devis</span>
                      </span>
                      {e.retard && <Badge variant="destructive">En retard</Badge>}
                      <span className="text-xs tabular-nums text-muted-foreground">{new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</span>
                      <span className="w-24 text-right tabular-nums font-medium"><Amount value={e.montant} /></span>
                    </li>
                  );
                  return (
                    <>
                      {retard.length > 0 && (
                        <section className="flex flex-col">
                          <header className="flex items-center justify-between py-2 text-sm">
                            <span className="text-destructive">En retard</span>
                            <span className="tabular-nums text-destructive"><Amount value={retard.reduce((t, e) => t + e.montant, 0)} /></span>
                          </header>
                          <ul className="flex flex-col divide-y divide-border">{retard.map(ligne)}</ul>
                        </section>
                      )}
                      {[...groupes.entries()].map(([cle, items]) => (
                        <section key={cle} className="flex flex-col">
                          <header className="flex items-center justify-between py-2 text-sm text-muted-foreground">
                            <span className="capitalize">{new Date(cle + "-01T00:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</span>
                            <span className="tabular-nums text-foreground"><Amount value={items.reduce((t, e) => t + e.montant, 0)} /></span>
                          </header>
                          <ul className="flex flex-col divide-y divide-border">{items.map(ligne)}</ul>
                        </section>
                      ))}
                    </>
                  );
                })()}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="font-heading text-xl font-medium">Frais fixes</CardTitle>
              <CardDescription>{formatEuro(totalMensuel, { decimales: true })} par mois</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setPanel("abo")}><Plus /> Ajouter un abonnement</Button>
              <Button variant="ghost" size="icon" aria-label="Voir le détail des abonnements" onClick={() => setDialogAbos(true)}><Eye /></Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            {abonnements.length === 0 ? (
              <EmptyState icon={Landmark} title="Aucun abonnement" description="Liste tes charges récurrentes pour que la projection de trésorerie en tienne compte." />
            ) : (
              <>
                <div className="relative mx-auto h-56 w-full max-w-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoriesFrais} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" stroke="none">
                        {categoriesFrais.map((c, i) => <Cell key={c.name} fill={`var(--chart-${(i % 5) + 1})`} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatEuro(Number(v), { decimales: true })} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-2xl tabular-nums">{formatEuro(totalMensuel)}</span>
                    <span className="text-xs text-muted-foreground">par mois</span>
                    <span className="text-xs text-muted-foreground">{formatEuro(totalMensuel * 12)} par an</span>
                  </div>
                </div>
                <ul className="flex flex-col divide-y divide-border text-sm">
                  {categoriesFrais.map((c, i) => (
                    <li key={c.name} className="flex items-start justify-between gap-3 py-3">
                      <span className="flex min-w-0 items-start gap-2">
                        <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} aria-hidden />
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium">{c.name}</span>
                          <span className="truncate text-xs text-muted-foreground">{c.noms.join(", ")}</span>
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end tabular-nums">
                        <span className="font-mono"><Amount value={c.value} /></span>
                        <span className="text-xs text-muted-foreground">{totalMensuel > 0 ? Math.round((c.value / totalMensuel) * 100) : 0} %</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <DetailDialog open={dialogAbos} onOpenChange={setDialogAbos} title="Abonnements" description={`${abonnements.length} abonnement${abonnements.length > 1 ? "s" : ""} · ${formatEuro(totalMensuel, { decimales: true })} par mois`}>
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr><th className="py-2 font-normal">Nom</th><th className="py-2 font-normal">Catégorie</th><th className="py-2 text-right font-normal">Montant</th></tr>
          </thead>
          <tbody>
            {abonnements.map((a) => (
              <tr key={a.id} className="border-t border-border">
                <td className="py-2">{a.nom || "Sans nom"}</td>
                <td className="py-2 text-muted-foreground">{a.categorie || "Divers"}</td>
                <td className="py-2 text-right tabular-nums">{formatEuro(a.montant, { decimales: true })} / {a.periodicite === "annuel" ? "an" : "mois"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DetailDialog>

      <SidePanel open={panel === "abo"} onOpenChange={(o) => setPanel(o ? "abo" : null)} title="Nouvel abonnement">
        <AbonnementForm
          onSaved={async (abo) => {
            const updated = [...abonnements, abo];
            setAbonnements(updated);
            await syncFraisMensuels(updated);
            setPanel(null);
            toast.success("Abonnement ajouté");
          }}
        />
      </SidePanel>

      <SidePanel open={panel === "prov"} onOpenChange={(o) => setPanel(o ? "prov" : null)} title="Nouvelle provision">
        <ProvisionForm
          onSaved={(p) => {
            setProvisions((prev) => [...prev, p]);
            setPanel(null);
            toast.success("Provision ajoutée");
          }}
        />
      </SidePanel>

      <ConfirmDialog
        open={deleteAbo !== null}
        onOpenChange={(o) => { if (!o) setDeleteAbo(null); }}
        title="Supprimer cet abonnement ?"
        description={deleteAbo ? `« ${deleteAbo.nom || "Sans nom"} » ne comptera plus dans les frais fixes.` : undefined}
        confirmLabel="Supprimer"
        destructive
        onConfirm={confirmDeleteAbo}
      />

      <ConfirmDialog
        open={deleteProv !== null}
        onOpenChange={(o) => { if (!o) setDeleteProv(null); }}
        title="Supprimer cette provision ?"
        confirmLabel="Supprimer"
        destructive
        onConfirm={confirmDeleteProv}
      />
    </>
  );
}
