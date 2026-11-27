"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type {
  Projet,
  Devis,
  TransactionCA,
  SessionHeureAvecProjet,
  Parametre,
  Objectif,
  Provision,
} from "@/lib/types";
import { computeHeuresParDevis, devisCapacityHeures } from "@/lib/heures-par-devis";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, FileText, Calculator, Download } from "lucide-react";
import { CaMensuelChart } from "./ca-mensuel-chart";
import { RepartitionCAChart } from "./repartition-ca-chart";
import { RepartitionHeuresChart } from "./repartition-heures-chart";
import { EvolutionHeuresChart } from "./evolution-heures-chart";
import { toast } from "sonner";
import { Amount } from "@/components/amount";
import { usePrivacyMode } from "@/lib/privacy-context";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { LoadingState, ErrorState } from "@/components/states";
import { SidePanel } from "@/components/side-panel";
import { DetailDialog } from "@/components/detail-dialog";
import { Segmented } from "@/components/segmented";
import { AddHeuresForm } from "@/components/forms/add-heures-form";
import { CreateDevisForm } from "@/components/forms/create-devis-form";
import { formatEuro, formatHeures } from "@/lib/format";
import { getEtiquette } from "@/lib/etiquettes";
const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = ["all", "2024", "2025", "2026"] as const;
const MOIS_NOMS = [
  "jan", "fev", "mar", "avr", "mai", "juin",
  "juil", "aout", "sep", "oct", "nov", "dec",
];

function getParam(params: Parametre[], cle: string, fallback: number): number {
  const p = params.find((p) => p.cle === cle);
  return p ? parseFloat(p.valeur) || fallback : fallback;
}

function todayStr(): string {
  return new Date().toISOString().split("T")[0];
}

function startOfWeek(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split("T")[0];
}

function startOfMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

const MOIS_LABELS = [
  "Jan", "Fev", "Mar", "Avr", "Mai", "Juin",
  "Juil", "Aout", "Sep", "Oct", "Nov", "Dec",
];

const PERIOD_LABELS: Record<string, string> = {
  today: "Aujourd'hui",
  week: "Cette semaine",
  month: "Ce mois",
};


export default function DashboardPage() {
  const { isHidden } = usePrivacyMode();
  const [projets, setProjets] = useState<Projet[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionCA[]>([]);
  const [sessions, setSessions] = useState<SessionHeureAvecProjet[]>([]);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [objectifs, setObjectifs] = useState<Objectif[]>([]);
  const [allDevis, setAllDevis] = useState<Devis[]>([]);
  const [provisions, setProvisions] = useState<Provision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>(String(CURRENT_YEAR));

  // Section 1 — period filter
  const [sessionPeriod, setSessionPeriod] = useState<string>("today");

  // Section 4 — Donut dropdowns
  const [donutCAYear, setDonutCAYear] = useState<string>(String(CURRENT_YEAR));
  const [donutHeuresYear, setDonutHeuresYear] = useState<string>(String(CURRENT_YEAR));

  // Section 5 — Evolution granularity
  const [evoGranularity, setEvoGranularity] = useState<string>("month");

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();

      async function fetchAllSessions() {
        const all: SessionHeureAvecProjet[] = [];
        const PAGE_SIZE = 1000;
        let from = 0;
        let hasMore = true;
        while (hasMore) {
          const { data, error } = await supabase
            .from("sessions_heures")
            .select("*, projets(nom, type)")
            .order("date", { ascending: false })
            .range(from, from + PAGE_SIZE - 1);
          if (error) return { data: null, error };
          all.push(...((data as SessionHeureAvecProjet[]) ?? []));
          hasMore = (data?.length ?? 0) === PAGE_SIZE;
          from += PAGE_SIZE;
        }
        return { data: all, error: null };
      }

      const [projetsRes, transactionsRes, sessionsRes, paramsRes, objectifsRes, devisRes, provisionsRes] =
        await Promise.all([
          supabase.from("projets_with_ca").select("*"),
          supabase
            .from("transactions_ca")
            .select("*")
            .order("date", { ascending: false }),
          fetchAllSessions(),
          supabase.from("parametres").select("*"),
          supabase
            .from("objectifs")
            .select("*")
            .order("annee", { ascending: true })
            .order("mois", { ascending: true }),
          supabase
            .from("devis")
            .select("*")
            .eq("statut", "signe"),
          supabase.from("provisions").select("*"),
        ]);

      const firstError =
        projetsRes.error || transactionsRes.error || sessionsRes.error || paramsRes.error || objectifsRes.error;
      if (firstError) {
        setError("Impossible de charger les donnees du dashboard.");
        toast.error("Erreur de chargement", { description: firstError.message });
        return;
      }

      setProjets((projetsRes.data as Projet[]) ?? []);
      setAllTransactions((transactionsRes.data as TransactionCA[]) ?? []);
      setSessions(sessionsRes.data ?? []);
      setParametres((paramsRes.data as Parametre[]) ?? []);
      setObjectifs((objectifsRes.data as Objectif[]) ?? []);
      setAllDevis((devisRes.data as Devis[]) ?? []);
      setProvisions((provisionsRes.data as Provision[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger les donnees du dashboard.");
      toast.error("Erreur reseau", { description: "Verifiez votre connexion internet." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ───── Section 1: Sessions by period ─────
  const filteredSessions = useMemo(() => {
    let minDate: string;
    if (sessionPeriod === "week") minDate = startOfWeek();
    else if (sessionPeriod === "month") minDate = startOfMonth();
    else minDate = todayStr();

    return sessions.filter((s) => s.date >= minDate);
  }, [sessions, sessionPeriod]);

  const totalHeuresPeriod = useMemo(
    () => filteredSessions.reduce((sum, s) => sum + s.duree, 0),
    [filteredSessions]
  );

  // TJM par projet = montant_total / jours_signes du dernier devis signé
  const tjmParProjet = useMemo(() => {
    const map = new Map<string, number>();
    // allDevis trié par date_signature desc — on prend le premier signé par projet
    const sorted = [...allDevis]
      .filter((d) => d.statut === "signe" && d.jours_signes > 0)
      .sort((a, b) => {
        const da = a.date_signature ?? a.created_at;
        const db = b.date_signature ?? b.created_at;
        return db.localeCompare(da);
      });
    for (const d of sorted) {
      if (d.projet_id && !map.has(d.projet_id)) {
        map.set(d.projet_id, d.montant_total / d.jours_signes);
      }
    }
    return map;
  }, [allDevis]);

  const valeurTempsBreakdown = useMemo(() => {
    const byProjet = new Map<string, { nom: string; valeur: number }>();
    for (const s of filteredSessions) {
      if (!s.facturable) continue;
      const tjm = tjmParProjet.get(s.projet_id) || 0;
      if (tjm <= 0) continue;
      const val = s.duree * (tjm / 8);
      const existing = byProjet.get(s.projet_id);
      if (existing) existing.valeur += val;
      else
        byProjet.set(s.projet_id, {
          nom: s.projets?.nom ?? "Inconnu",
          valeur: val,
        });
    }
    const list = [...byProjet.values()].sort((a, b) => b.valeur - a.valeur);
    const total = list.reduce((sum, p) => sum + p.valeur, 0);
    return { list, total };
  }, [filteredSessions, tjmParProjet]);

  const valeurTempsFacturable = valeurTempsBreakdown.total;

  // ───── Shared: client project IDs ─────
  const clientProjetIds = useMemo(
    () => new Set(projets.filter((p) => p.type === "client").map((p) => p.id)),
    [projets]
  );

  // ───── Filter transactions by selected year (for CA chart + KPI CA) ─────
  const transactions = useMemo(() => {
    if (selectedYear === "all") return allTransactions;
    const year = parseInt(selectedYear);
    return allTransactions.filter((t) => new Date(t.date).getFullYear() === year);
  }, [allTransactions, selectedYear]);

  const isCurrentYear = selectedYear === String(CURRENT_YEAR);

  // ───── Section 2 KPI: Objectif annuel pour l'année sélectionnée ─────
  const objectifAnnuel = useMemo(() => {
    if (selectedYear === "all") return 0;
    const year = parseInt(selectedYear);
    // Somme des objectifs mensuels (mois != 0) pour l'année sélectionnée
    return objectifs
      .filter((o) => o.annee === year && o.mois !== 0)
      .reduce((sum, o) => sum + o.ca_cible, 0);
  }, [objectifs, selectedYear]);

  const soldeComptePro = getParam(parametres, "solde_compte_pro", 0);
  const fraisMensuels = getParam(parametres, "frais_mensuels_fixes", 131.67);
  const soldeUpdatedAt = parametres.find((p) => p.cle === "solde_compte_pro")?.updated_at ?? null;

  const tauxUrssafParam = parametres.find((p) => p.cle === "taux_urssaf");
  const tauxImpotsParam = parametres.find((p) => p.cle === "taux_impots");
  const hasTaux = tauxUrssafParam != null && tauxImpotsParam != null;
  const tauxUrssaf = hasTaux ? parseFloat(tauxUrssafParam.valeur) : 0;
  const tauxImpots = hasTaux ? parseFloat(tauxImpotsParam.valeur) : 0;

  // ───── KPI: CA ─────
  const caEncaisse = useMemo(
    () =>
      transactions
        .filter((t) => t.statut === "paye" && clientProjetIds.has(t.projet_id))
        .reduce((sum, t) => sum + t.montant, 0),
    [transactions, clientProjetIds]
  );

  const caEnAttente = useMemo(
    () =>
      transactions
        .filter((t) => t.statut === "en_attente" && clientProjetIds.has(t.projet_id))
        .reduce((sum, t) => sum + t.montant, 0),
    [transactions, clientProjetIds]
  );

  const caDevise = useMemo(
    () =>
      transactions
        .filter((t) => t.statut === "signe" && clientProjetIds.has(t.projet_id))
        .reduce((sum, t) => sum + t.montant, 0),
    [transactions, clientProjetIds]
  );

  // ───── KPI: Net mensuel — réel + à venir ─────
  const coefNet = 1 - tauxUrssaf - tauxImpots;

  // Période utilisée par les moyennes de salaire net, pilotée par le selecteur d'année.
  // "all" → depuis novembre 2024 (premier mois d'activité traqué).
  const netPeriod = useMemo(() => {
    const now = new Date();
    const firstOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    // Dernier jour du mois précédent (= fin des mois pleinement écoulés).
    const lastPastDay = new Date(firstOfCurrentMonth.getTime() - 86_400_000);
    const lastPastDayStr = lastPastDay.toISOString().split("T")[0];
    const lastPastMonthIdx = lastPastDay.getMonth();
    const lastPastYear = lastPastDay.getFullYear();

    if (selectedYear === "all") {
      const start = new Date(2024, 9, 1); // Oct 1 2024
      const moisEcoules =
        (firstOfCurrentMonth.getFullYear() - start.getFullYear()) * 12 +
        (firstOfCurrentMonth.getMonth() - start.getMonth());
      const rangeLabel =
        moisEcoules > 0
          ? `oct. 2024 → ${MOIS_NOMS[lastPastMonthIdx]} ${lastPastYear}`
          : "—";
      return {
        startStr: "2024-10-01",
        endFullStr: now.toISOString().split("T")[0],
        endPastStr: lastPastDayStr,
        moisEcoules,
        label: "depuis oct. 2024",
        rangeLabel,
        isCurrent: false,
      };
    }
    const year = parseInt(selectedYear);
    const isFuture = year > now.getFullYear();
    const isPast = year < now.getFullYear();
    const isCurrent = year === now.getFullYear();

    let moisEcoules: number;
    let endPastStr: string;
    let rangeLabel: string;
    if (isFuture) {
      moisEcoules = 0;
      endPastStr = `${year}-01-01`;
      rangeLabel = "—";
    } else if (isPast) {
      moisEcoules = 12;
      endPastStr = `${year}-12-31`;
      rangeLabel = `janv. → dec. ${year}`;
    } else {
      moisEcoules = now.getMonth();
      endPastStr = moisEcoules === 0 ? `${year}-01-01` : lastPastDayStr;
      rangeLabel =
        moisEcoules === 0
          ? "—"
          : moisEcoules === 1
          ? `janv. ${year}`
          : `janv. → ${MOIS_NOMS[lastPastMonthIdx]} ${year}`;
    }
    return {
      startStr: `${year}-01-01`,
      endFullStr: `${year}-12-31`,
      endPastStr,
      moisEcoules,
      label: String(year),
      rangeLabel,
      isCurrent,
    };
  }, [selectedYear]);

  const netReel = useMemo(() => {
    if (!hasTaux) return null;
    if (netPeriod.moisEcoules === 0) return null;

    // Borne haute = dernier jour des mois pleinement écoulés
    // (ex: en avril, on compte janvier → mars uniquement).
    const caPayeAnnee = allTransactions
      .filter((t) => {
        if (t.statut !== "paye" && t.statut !== "en_attente") return false;
        const dp = t.date_paiement ?? t.date;
        return dp >= netPeriod.startStr && dp <= netPeriod.endPastStr && clientProjetIds.has(t.projet_id);
      })
      .reduce((sum, t) => sum + t.montant, 0);

    return {
      montant: (caPayeAnnee / netPeriod.moisEcoules) * coefNet,
      mois: netPeriod.moisEcoules,
    };
  }, [allTransactions, clientProjetIds, hasTaux, coefNet, netPeriod]);

  const netAVenir = useMemo(() => {
    if (!hasTaux) return null;
    if (!netPeriod.isCurrent) return null;

    const txNonPayees = allTransactions.filter((t) => {
      if (t.statut === "paye") return false;
      const dp = t.date_paiement ?? t.date;
      return dp >= netPeriod.startStr && dp <= netPeriod.endFullStr && clientProjetIds.has(t.projet_id);
    });

    if (txNonPayees.length === 0) return null;

    // Dernier mois parmi les non-payées
    let dernierMois = 0;
    for (const t of txNonPayees) {
      const dp = t.date_paiement ?? t.date;
      const m = new Date(dp).getMonth();
      if (m > dernierMois) dernierMois = m;
    }

    const nbMois = dernierMois + 1;
    const caTotal = allTransactions
      .filter((t) => {
        const dp = t.date_paiement ?? t.date;
        return dp >= netPeriod.startStr && dp <= netPeriod.endFullStr && clientProjetIds.has(t.projet_id);
      })
      .reduce((sum, t) => sum + t.montant, 0);

    return {
      montant: (caTotal / nbMois) * coefNet,
      mois: nbMois,
      dernierMoisLabel: MOIS_NOMS[dernierMois],
    };
  }, [allTransactions, clientProjetIds, hasTaux, coefNet, netPeriod]);

  const netAnneeComplete = useMemo(() => {
    if (!hasTaux) return null;
    if (selectedYear === "all") return null;

    const caTotalAnnee = allTransactions
      .filter((t) => {
        const dp = t.date_paiement ?? t.date;
        return dp >= netPeriod.startStr && dp <= netPeriod.endFullStr && clientProjetIds.has(t.projet_id);
      })
      .reduce((sum, t) => sum + t.montant, 0);

    if (caTotalAnnee === 0) return null;

    return (caTotalAnnee * coefNet) / 12;
  }, [allTransactions, clientProjetIds, hasTaux, coefNet, netPeriod, selectedYear]);

  // ───── KPI: Jours signes (current year) ─────
  const devisSignesAnnee = useMemo(() => {
    const year = CURRENT_YEAR;
    return allDevis.filter((d) => {
      if (!d.projet_id || !clientProjetIds.has(d.projet_id)) return false;
      const sigDate = d.date_signature ?? d.created_at;
      return new Date(sigDate).getFullYear() === year;
    });
  }, [allDevis, clientProjetIds]);

  const joursSignes = useMemo(
    () => devisSignesAnnee.reduce((sum, d) => sum + (d.jours_signes ?? 0), 0),
    [devisSignesAnnee]
  );

  const tjmMoyenPondere = useMemo(() => {
    const totalJours = devisSignesAnnee.reduce((sum, d) => sum + (d.jours_signes ?? 0), 0);
    if (totalJours === 0) return null;
    const totalMontant = devisSignesAnnee.reduce((sum, d) => sum + (d.montant_total ?? 0), 0);
    return { valeur: Math.round(totalMontant / totalJours), nbDevis: devisSignesAnnee.length };
  }, [devisSignesAnnee]);

  // ───── KPI: Jours restants à travailler (devis signés non clôturés) ─────
  const joursRestantsInfo = useMemo(() => {
    const byProjet = new Map<string, Devis[]>();
    for (const d of allDevis) {
      if (!d.projet_id) continue;
      const arr = byProjet.get(d.projet_id) ?? [];
      arr.push(d);
      byProjet.set(d.projet_id, arr);
    }

    const sessionsInput = sessions.map((s) => ({
      date: s.date,
      duree: s.duree,
      facturable: s.facturable,
      projet_id: s.projet_id,
    }));

    let totalJours = 0;
    let totalHeures = 0;
    let nbDevisEnCours = 0;

    for (const [projetId, devisDuProjet] of byProjet) {
      const heuresAttribuees = computeHeuresParDevis(devisDuProjet, sessionsInput, projetId);
      for (const d of devisDuProjet) {
        if (d.statut_heures !== "en_cours") continue;
        nbDevisEnCours++;
        const capacity = devisCapacityHeures(d);
        const attribuees = heuresAttribuees[d.id] ?? 0;
        const heuresRestantes = Math.max(0, capacity - attribuees);
        const base = d.base_journee ?? 7;
        if (base > 0) totalJours += heuresRestantes / base;
        totalHeures += heuresRestantes;
      }
    }

    return { jours: totalJours, heures: totalHeures, nbDevisEnCours };
  }, [allDevis, sessions]);

  // ───── KPI: % de l'année écoulée (pour comparer au % d'objectif rempli) ─────
  const pctAnneeEcoulee = useMemo(() => {
    if (selectedYear === "all") return 0;
    const year = parseInt(selectedYear);
    const now = new Date();
    if (year < now.getFullYear()) return 100;
    if (year > now.getFullYear()) return 0;
    const start = new Date(year, 0, 1);
    const diff = (now.getTime() - start.getTime()) / 86_400_000;
    return Math.min(100, (diff / 365) * 100);
  }, [selectedYear]);

  // ───── KPI: Tresorerie ─────
  const todayDate = new Date().toISOString().split("T")[0];
  const totalProvisions = useMemo(
    () =>
      provisions
        .filter((p) => !p.date_prevue || p.date_prevue >= todayDate)
        .reduce((sum, p) => sum + p.montant, 0),
    [provisions, todayDate]
  );
  const soldeDisponible = soldeComptePro - totalProvisions;
  const salaireVersable6m = (soldeDisponible - fraisMensuels * 6) / 6;

  // ───── Section 3: Chart data ─────
  const chartData = useMemo(() => {
    // All-time : série mensuelle d'octobre 2024 au mois en cours (label "Mois AA").
    if (selectedYear === "all") {
      const start = new Date(2024, 9, 1); // Oct 1 2024
      const now = new Date();
      const points: {
        mois: string;
        objectif: number;
        paye: number;
        en_attente: number;
        urssaf: number;
      }[] = [];
      const cursor = new Date(start);
      while (
        cursor.getFullYear() < now.getFullYear() ||
        (cursor.getFullYear() === now.getFullYear() &&
          cursor.getMonth() <= now.getMonth())
      ) {
        points.push({
          mois: `${MOIS_LABELS[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(2)}`,
          objectif: 0,
          paye: 0,
          en_attente: 0,
          urssaf: 0,
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }

      for (const t of transactions) {
        if (!clientProjetIds.has(t.projet_id)) continue;
        const d = new Date(t.date);
        const idx =
          (d.getFullYear() - start.getFullYear()) * 12 +
          (d.getMonth() - start.getMonth());
        if (idx < 0 || idx >= points.length) continue;
        if (t.statut === "paye") points[idx].paye += t.montant;
        else if (t.statut === "signe" || t.statut === "en_attente")
          points[idx].en_attente += t.montant;
      }

      return points.map((p) => ({
        ...p,
        paye: Math.round(p.paye),
        en_attente: Math.round(p.en_attente),
        urssaf: hasTaux ? Math.round(p.paye * tauxUrssaf) : 0,
      }));
    }

    const objectifMensuel = objectifAnnuel > 0 ? objectifAnnuel / 12 : 0;
    const payeParMois = new Array(12).fill(0);
    const attenteParMois = new Array(12).fill(0);

    for (const t of transactions) {
      if (!clientProjetIds.has(t.projet_id)) continue;
      const mois = new Date(t.date).getMonth();
      if (t.statut === "paye") payeParMois[mois] += t.montant;
      else if (t.statut === "signe" || t.statut === "en_attente") attenteParMois[mois] += t.montant;
    }

    return MOIS_LABELS.map((label, i) => ({
      mois: label,
      objectif: Math.round(objectifMensuel),
      paye: Math.round(payeParMois[i]),
      en_attente: Math.round(attenteParMois[i]),
      urssaf: hasTaux ? Math.round(payeParMois[i] * tauxUrssaf) : 0,
    }));
  }, [transactions, objectifAnnuel, clientProjetIds, selectedYear, hasTaux, tauxUrssaf]);

  // ───── Section 4a: Donut CA par projet ─────
  const donutCAData = useMemo(() => {
    const projetMap = new Map<string, { nom: string; montant: number }>();
    const filteredTx =
      donutCAYear === "all"
        ? allTransactions
        : allTransactions.filter((t) => new Date(t.date).getFullYear() === parseInt(donutCAYear));

    for (const t of filteredTx) {
      if (t.statut !== "paye" || !clientProjetIds.has(t.projet_id)) continue;
      const proj = projets.find((p) => p.id === t.projet_id);
      const nom = proj?.nom ?? "Inconnu";
      const existing = projetMap.get(t.projet_id);
      if (existing) existing.montant += t.montant;
      else projetMap.set(t.projet_id, { nom, montant: t.montant });
    }

    return [...projetMap.values()];
  }, [allTransactions, clientProjetIds, projets, donutCAYear]);

  // ───── Section 4b: Donut heures par projet ─────
  const donutHeuresData = useMemo(() => {
    const projetMap = new Map<string, { nom: string; heures: number }>();
    const filteredSes =
      donutHeuresYear === "all"
        ? sessions
        : sessions.filter((s) => new Date(s.date).getFullYear() === parseInt(donutHeuresYear));

    for (const s of filteredSes) {
      const nom = s.projets?.nom ?? "Inconnu";
      const existing = projetMap.get(s.projet_id);
      if (existing) existing.heures += s.duree;
      else projetMap.set(s.projet_id, { nom, heures: s.duree });
    }

    return [...projetMap.values()];
  }, [sessions, donutHeuresYear]);

  // ───── Section 5: Evolution heures ─────
  const evolutionData = useMemo(() => {
    // Start from Oct 2024
    const startDate = new Date(2024, 9, 1); // Oct 2024
    const now = new Date();

    if (evoGranularity === "month") {
      const points: { label: string; heures: number }[] = [];
      const cursor = new Date(startDate);

      while (cursor <= now) {
        const y = cursor.getFullYear();
        const m = cursor.getMonth();
        const key = `${MOIS_LABELS[m]} ${y.toString().slice(2)}`;
        const total = sessions
          .filter((s) => {
            const d = new Date(s.date);
            return d.getFullYear() === y && d.getMonth() === m;
          })
          .reduce((sum, s) => sum + s.duree, 0);
        points.push({ label: key, heures: Math.round(total * 10) / 10 });
        cursor.setMonth(cursor.getMonth() + 1);
      }
      return points;
    }

    // Weekly
    const points: { label: string; heures: number }[] = [];
    const cursor = new Date(startDate);
    // Align to Monday
    const day = cursor.getDay();
    cursor.setDate(cursor.getDate() - day + (day === 0 ? -6 : 1));

    while (cursor <= now) {
      const weekEnd = new Date(cursor);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const startStr = cursor.toISOString().split("T")[0];
      const endStr = weekEnd.toISOString().split("T")[0];

      const total = sessions
        .filter((s) => s.date >= startStr && s.date <= endStr)
        .reduce((sum, s) => sum + s.duree, 0);

      const label = `${cursor.getDate()}/${cursor.getMonth() + 1}`;
      points.push({ label, heures: Math.round(total * 10) / 10 });
      cursor.setDate(cursor.getDate() + 7);
    }
    return points;
  }, [sessions, evoGranularity]);

  // ───── Loading ─────

  // ───── Refonte : rendu (lot 2) ─────
  const router = useRouter();
  const [panel, setPanel] = useState<null | "heures" | "devis" | "urssaf" | "salaire">(null);
  const [simBrut, setSimBrut] = useState("");

  const projetOptions = useMemo(() => projets.map((p) => ({ id: p.id, nom: p.nom })), [projets]);
  const anneeOptions = useMemo(
    () => Array.from({ length: CURRENT_YEAR - 2023 }, (_, i) => String(2024 + i)),
    []
  );

  const simBrutNum = parseFloat(simBrut) || 0;
  const simUrssaf = simBrutNum * tauxUrssaf;
  const simImpots = simBrutNum * tauxImpots;
  const simNet = simBrutNum - simUrssaf - simImpots;

  const netSalaire = netAnneeComplete ?? netReel?.montant ?? null;
  const pctObjectif = objectifAnnuel > 0 ? Math.round((caEncaisse / objectifAnnuel) * 100) : null;

  const filtersNode = (
    <Select value={selectedYear} items={[{ value: "all", label: "Toutes" }, ...anneeOptions.map((y) => ({ value: y, label: y }))]} onValueChange={(v) => { if (v) setSelectedYear(v); }}>
      <SelectTrigger className="w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Toutes</SelectItem>
        {anneeOptions.map((y) => (
          <SelectItem key={y} value={y}>{y}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const pageActions = [
    { label: "Ajouter des heures", icon: Clock, onSelect: () => setPanel("heures") },
    { label: "Créer un devis", icon: FileText, onSelect: () => setPanel("devis") },
    { label: "Exporter un rapport", icon: Download, onSelect: () => router.push("/statistiques") },
    { label: "Simuler mon URSSAF", icon: Calculator, onSelect: () => setPanel("urssaf") },
  ];

  const yearSelect = (
    value: string,
    onChange: (v: string) => void,
    id: string,
    width: string
  ) => (
    <Select value={value} items={[{ value: "all", label: "Toutes" }, ...anneeOptions.map((y) => ({ value: y, label: y }))]} onValueChange={(v) => { if (v) onChange(v); }}>
      <SelectTrigger id={id} className={width}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Toutes</SelectItem>
        {anneeOptions.map((y) => (
          <SelectItem key={y} value={y}>{y}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        filters={filtersNode}
        filtersSummary={selectedYear === "all" ? "Toutes les années" : selectedYear}
        actions={pageActions}
      />

      {loading ? (
        <LoadingState kpis={4} rows={3} />
      ) : error ? (
        <ErrorState
          description={error}
          onRetry={() => {
            setLoading(true);
            fetchData();
          }}
        />
      ) : (
        <div className="flex flex-col gap-6">
          <KpiGrid>
            <KpiCard
              label="Chiffre d'affaires"
              value={<Amount value={caEncaisse} />}
              footer={
                <div className="flex flex-col gap-2">
                  {objectifAnnuel > 0 && (
                    <>
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${Math.min(100, pctObjectif ?? 0)}%` }}
                        />
                      </div>
                      <span>
                        {pctObjectif} % de l&apos;objectif · <Amount value={objectifAnnuel} />
                      </span>
                    </>
                  )}
                  <span>
                    En attente : <Amount value={caEnAttente} />
                  </span>
                </div>
              }
            />

            <KpiCard
              label="Salaire mensuel net"
              value={netSalaire !== null ? <Amount value={netSalaire} /> : "—"}
              footer={
                <Button variant="ghost" size="sm" onClick={() => setPanel("salaire")}>
                  Voir le détail
                </Button>
              }
            />

            <KpiCard
              label="Solde Qonto"
              value={isCurrentYear ? <Amount value={soldeComptePro} /> : "—"}
              footer={
                isCurrentYear ? (
                  <span>
                    Disponible après provisions : <Amount value={soldeDisponible} />
                  </span>
                ) : (
                  <span>Affiché pour l&apos;année en cours uniquement</span>
                )
              }
            />

            <KpiCard
              label="Heures de travail"
              value={formatHeures(totalHeuresPeriod)}
              footer={
                <div className="flex flex-col gap-2">
                  <Segmented
                    label="Période des heures"
                    value={sessionPeriod as "today" | "week" | "month"}
                    onChange={(v) => setSessionPeriod(v)}
                    options={[
                      { value: "today", label: "Jour" },
                      { value: "week", label: "Semaine" },
                      { value: "month", label: "Mois" },
                    ]}
                  />
                  <span>Reste sur devis en cours : {formatHeures(joursRestantsInfo.heures)}</span>
                </div>
              }
            />
          </KpiGrid>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Chiffre d&apos;affaires mensuel</CardTitle>
                <CardDescription>
                  {selectedYear === "all" ? "Toutes les années" : selectedYear}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CaMensuelChart data={chartData} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Répartition CA par projet</CardTitle>
                <CardAction>{yearSelect(donutCAYear, setDonutCAYear, "donut-ca-annee", "w-32")}</CardAction>
              </CardHeader>
              <CardContent>
                <RepartitionCAChart data={donutCAData} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Répartition heures par projet</CardTitle>
                <CardAction>{yearSelect(donutHeuresYear, setDonutHeuresYear, "donut-heures-annee", "w-32")}</CardAction>
              </CardHeader>
              <CardContent>
                <RepartitionHeuresChart data={donutHeuresData} />
              </CardContent>
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Évolution des heures</CardTitle>
                <CardAction>
                  <Select value={evoGranularity} items={[{ value: "month", label: "Par mois" }, { value: "week", label: "Par semaine" }]} onValueChange={(v) => { if (v) setEvoGranularity(v); }}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="month">Par mois</SelectItem>
                      <SelectItem value="week">Par semaine</SelectItem>
                    </SelectContent>
                  </Select>
                </CardAction>
              </CardHeader>
              <CardContent>
                <EvolutionHeuresChart data={evolutionData} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <SidePanel open={panel === "heures"} onOpenChange={(o) => setPanel(o ? "heures" : null)} title="Ajouter des heures">
        <AddHeuresForm
          projets={projetOptions}
          onSaved={() => {
            setPanel(null);
            fetchData();
          }}
        />
      </SidePanel>

      <SidePanel open={panel === "devis"} onOpenChange={(o) => setPanel(o ? "devis" : null)} title="Créer un devis">
        <CreateDevisForm
          projets={projetOptions}
          onSaved={() => {
            setPanel(null);
            fetchData();
          }}
        />
      </SidePanel>

      <DetailDialog
        open={panel === "urssaf"}
        onOpenChange={(o) => setPanel(o ? "urssaf" : null)}
        title="Simuler mon URSSAF"
        description="Montant net estimé après cotisations et impôts."
      >
        {hasTaux ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sim-brut">Montant brut (€)</Label>
              <Input
                id="sim-brut"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={simBrut}
                onChange={(e) => setSimBrut(e.target.value)}
              />
            </div>
            <dl className="flex flex-col gap-2 rounded-xl border border-border p-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">URSSAF ({(tauxUrssaf * 100).toFixed(1)} %)</dt><dd className="tabular-nums">−{formatEuro(simUrssaf, { decimales: true })}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Impôts ({(tauxImpots * 100).toFixed(1)} %)</dt><dd className="tabular-nums">−{formatEuro(simImpots, { decimales: true })}</dd></div>
              <div className="flex justify-between font-medium"><dt>Net</dt><dd className="tabular-nums">{formatEuro(simNet, { decimales: true })}</dd></div>
            </dl>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Les taux URSSAF et impôts ne sont pas configurés. Ils se règlent dans Paramètres.
          </p>
        )}
      </DetailDialog>

      <DetailDialog
        open={panel === "salaire"}
        onOpenChange={(o) => setPanel(o ? "salaire" : null)}
        title="Salaire mensuel net"
        description={netPeriod.label}
      >
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Réel ({netReel ? `${netReel.mois} mois` : "—"})</dt><dd className="tabular-nums">{netReel ? <Amount value={netReel.montant} /> : "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">À venir (jusqu&apos;à {netAVenir?.dernierMoisLabel ?? "—"})</dt><dd className="tabular-nums">{netAVenir ? <Amount value={netAVenir.montant} /> : "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Moyenne de l&apos;année</dt><dd className="tabular-nums">{netAnneeComplete !== null ? <Amount value={netAnneeComplete} /> : "—"}</dd></div>
        </dl>
      </DetailDialog>
    </>
  );
}
