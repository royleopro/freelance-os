"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Projet, Devis, TransactionCA, SessionHeureAvecProjet, Parametre, Objectif, Provision } from "@/lib/types";
import { SemaineCalendrierCard } from "./semaine-calendrier-card";
import { formatEuro, formatHeures } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Segmented } from "@/components/segmented";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, ErrorState } from "@/components/states";
import { SidePanel } from "@/components/side-panel";
import { DetailDialog } from "@/components/detail-dialog";
import { AddHeuresForm } from "@/components/forms/add-heures-form";
import { CreateDevisForm } from "@/components/forms/create-devis-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Calculator, ChevronLeft, ChevronRight, Clock, Download, Eye, ExternalLink, FileText, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const CURRENT_YEAR = new Date().getFullYear();
/** Années proposées : de 2024 jusqu'à l'année N+1 incluse. */
const YEARS = Array.from({ length: CURRENT_YEAR + 1 - 2024 + 1 }, (_, i) => 2024 + i);
const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const MOIS_COURT = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

type Level = "annee" | "mois" | "semaine" | "jour";

function iso(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function lundiDe(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}
function numeroSemaine(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const jour = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - jour);
  const debutAnnee = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - debutAnnee.getTime()) / 86400000 + 1) / 7);
}

function getParam(params: Parametre[], cle: string, fallback: number): number {
  const p = params.find((x) => x.cle === cle);
  return p ? parseFloat(p.valeur) || fallback : fallback;
}

export default function DashboardPage() {
  const router = useRouter();
  const [projets, setProjets] = useState<Projet[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [sessions, setSessions] = useState<SessionHeureAvecProjet[]>([]);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [objectifs, setObjectifs] = useState<Objectif[]>([]);
  const [devis, setDevis] = useState<Devis[]>([]);
  const [provisions, setProvisions] = useState<Provision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [year, setYear] = useState<number>(CURRENT_YEAR);
  const [caSeg, setCaSeg] = useState<"mois" | "annee">("annee");
  const [level, setLevel] = useState<Level>("semaine");
  const [hMonth, setHMonth] = useState(new Date().getMonth());
  const [hWeek, setHWeek] = useState(() => iso(lundiDe(new Date())));
  const [hDay, setHDay] = useState(() => iso(new Date()));
  const [panel, setPanel] = useState<null | "heures" | "devis">(null);
  const [dialog, setDialog] = useState<null | "urssaf" | "salaire" | "solde" | "ca">(null);
  const [salaireTab, setSalaireTab] = useState<"actuel" | "previsionnel">("actuel");
  const [syncing, setSyncing] = useState(false);
  const [montantUrssaf, setMontantUrssaf] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      async function fetchAllSessions() {
        const all: SessionHeureAvecProjet[] = [];
        const PAGE = 1000;
        let from = 0;
        for (;;) {
          const { data, error } = await supabase
            .from("sessions_heures")
            .select("*, projets(nom, type)")
            .order("date", { ascending: false })
            .range(from, from + PAGE - 1);
          if (error) return { data: null, error };
          all.push(...((data as SessionHeureAvecProjet[]) ?? []));
          if ((data?.length ?? 0) < PAGE) break;
          from += PAGE;
        }
        return { data: all, error: null };
      }
      const [pr, tx, se, pa, ob, de, pv] = await Promise.all([
        supabase.from("projets_with_ca").select("*"),
        supabase.from("transactions_ca").select("*").order("date", { ascending: false }),
        fetchAllSessions(),
        supabase.from("parametres").select("*"),
        supabase.from("objectifs").select("*"),
        supabase.from("devis").select("*").eq("statut", "signe"),
        supabase.from("provisions").select("*"),
      ]);
      const firstError = pr.error || tx.error || se.error || pa.error || ob.error;
      if (firstError) {
        setError("Impossible de charger les données du dashboard.");
        toast.error("Erreur de chargement", { description: firstError.message });
        return;
      }
      setProjets((pr.data as Projet[]) ?? []);
      setTransactions((tx.data as TransactionCA[]) ?? []);
      setSessions(se.data ?? []);
      setParametres((pa.data as Parametre[]) ?? []);
      setObjectifs((ob.data as Objectif[]) ?? []);
      setDevis((de.data as Devis[]) ?? []);
      setProvisions((pv.data as Provision[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger les données du dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) fetchData();
    });
    return () => {
      active = false;
    };
  }, [fetchData]);

  // ───── Données (calculs) ─────
  const clientIds = useMemo(() => new Set(projets.filter((p) => p.type === "client").map((p) => p.id)), [projets]);
  const tauxUrssaf = getParam(parametres, "taux_urssaf", 0.256);
  const tauxImpots = getParam(parametres, "taux_impots", 0.02);
  const fraisMensuels = getParam(parametres, "frais_mensuels_fixes", 131.67);
  const soldeCompte = getParam(parametres, "solde_compte_pro", 0);
  const soldeUpdatedAt = parametres.find((p) => p.cle === "solde_compte_pro")?.updated_at ?? null;
  const isCurrentYear = year === CURRENT_YEAR;
  const isFutureYear = year > CURRENT_YEAR;

  /** Changement d'année : la navigation repart de la vue de base de l'année choisie. */
  function changerAnnee(y: number) {
    const aujourdhui = new Date();
    setYear(y);
    setLevel(y === CURRENT_YEAR ? "semaine" : "annee");
    setHMonth(aujourdhui.getMonth());
    setHWeek(iso(lundiDe(aujourdhui)));
    setHDay(iso(aujourdhui));
  }

  // Transactions clients, datées par paiement (ou par date)
  const txClient = useMemo(
    () =>
      transactions
        .filter((t) => clientIds.has(t.projet_id))
        .map((t) => ({ ...t, dp: t.date_paiement ?? t.date })),
    [transactions, clientIds]
  );

  const txPeriode = useMemo(
    () =>
      txClient.filter((t) => {
        const d = new Date(t.dp);
        if (d.getFullYear() !== year) return false;
        return caSeg === "annee" || d.getMonth() === caMonthIdx();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [txClient, year, caSeg]
  );

  function caMonthIdx() {
    return isCurrentYear ? new Date().getMonth() : 11;
  }

  const caPaye = txPeriode.filter((t) => t.statut === "paye").reduce((s, t) => s + t.montant, 0);
  const caAttente = txPeriode.filter((t) => t.statut === "en_attente").reduce((s, t) => s + t.montant, 0);
  const caSigne = txPeriode.filter((t) => t.statut === "signe").reduce((s, t) => s + t.montant, 0);
  const caHorsPrev = caPaye + caAttente + caSigne;

  const objectifPeriode = useMemo(() => {
    if (caSeg === "mois") {
      return objectifs.find((o) => o.annee === year && o.mois === caMonthIdx() + 1)?.ca_cible ?? 0;
    }
    return objectifs.filter((o) => o.annee === year && o.mois !== 0).reduce((s, o) => s + o.ca_cible, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectifs, year, caSeg, isCurrentYear]);

  const pctObjectif = objectifPeriode > 0 ? Math.round((caHorsPrev / objectifPeriode) * 100) : null;
  const caTotalEchelle = Math.max(caHorsPrev, objectifPeriode, 1);

  // Salaire net : CA annuel → net mensuel (URSSAF, impôts, frais fixes)
  const coef = 1 - tauxUrssaf - tauxImpots;
  const netMensuel = (ca: number) => (ca * coef - fraisMensuels * 12) / 12;
  const caAnnee = useMemo(
    () =>
      txClient
        .filter((t) => new Date(t.dp).getFullYear() === year)
        .reduce((s, t) => s + (t.statut === "paye" || t.statut === "en_attente" || t.statut === "signe" ? t.montant : 0), 0),
    [txClient, year]
  );
  const caAnneeSeule = useMemo(
    () => txClient.filter((t) => new Date(t.dp).getFullYear() === year && t.statut === "paye").reduce((s, t) => s + t.montant, 0),
    [txClient, year]
  );
  const prevu = txClient
    .filter((t) => new Date(t.dp).getFullYear() === year && (t.statut as string) === "previsionnel")
    .reduce((s, t) => s + t.montant, 0);
  // Salaire net de la période affichée (mois ou année, comme la carte CA) et son objectif
  const netDe = (ca: number) => (caSeg === "mois" ? ca * coef - fraisMensuels : netMensuel(ca));
  const prevuPeriode = txPeriode.filter((t) => t.statut === "previsionnel").reduce((s, t) => s + t.montant, 0);
  const netPeriode = netDe(caHorsPrev);
  const netAvecPrev = netDe(caHorsPrev + prevuPeriode);
  // Objectif net = objectif de CA de la période, converti avec la même formule ; null si aucun objectif défini
  const netObjectif: number | null = objectifPeriode > 0 ? netDe(objectifPeriode) : null;
  const netHorsPrev = netPeriode;
  // Onglet choisi : « Prévisionnel » ajoute les paiements prévisionnels de la période
  const netAffiche = salaireTab === "previsionnel" ? netAvecPrev : netPeriode;

  // Solde : provisions non échues
  const todayStr = iso(new Date());
  const totalProvisions = provisions
    .filter((p) => !p.date_prevue || p.date_prevue >= todayStr)
    .reduce((s, p) => s + p.montant, 0);
  const soldeDisponible = soldeCompte - totalProvisions;

  // Heures : sessions de l'année, avec drill-down année → mois → semaine → jour
  const sessionsAnnee = useMemo(() => sessions.filter((s) => new Date(s.date).getFullYear() === year), [sessions, year]);

  const hoursByMonth = useMemo(() => {
    const arr = Array.from({ length: 12 }, () => 0);
    for (const s of sessionsAnnee) arr[new Date(s.date).getMonth()] += s.duree;
    return arr;
  }, [sessionsAnnee]);

  const weeksOfMonth = useMemo(() => {
    const first = new Date(year, hMonth, 1);
    const last = new Date(year, hMonth + 1, 0);
    const keys: string[] = [];
    for (let d = lundiDe(first); d <= last; d.setDate(d.getDate() + 7)) keys.push(iso(d));
    return keys.map((key) => {
      const start = new Date(key + "T00:00:00");
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return iso(d);
      });
      const total = sessionsAnnee.filter((s) => days.includes(s.date)).reduce((sum, s) => sum + s.duree, 0);
      return { key, days, total };
    });
  }, [sessionsAnnee, year, hMonth]);

  const weekDays = useMemo(() => {
    const start = new Date(hWeek + "T00:00:00");
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = iso(d);
      const total = sessionsAnnee.filter((s) => s.date === key).reduce((sum, s) => sum + s.duree, 0);
      return { key, label: `${JOURS[i]} ${d.getDate()}`, total };
    });
  }, [sessionsAnnee, hWeek]);

  const dayByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessionsAnnee.filter((x) => x.date === hDay)) {
      const nom = s.projets?.nom ?? "Inconnu";
      map.set(nom, (map.get(nom) ?? 0) + s.duree);
    }
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [sessionsAnnee, hDay]);

  const heuresAffichees = useMemo(() => {
    if (level === "annee") return hoursByMonth.reduce((a, b) => a + b, 0);
    if (level === "mois") return weeksOfMonth.reduce((a, w) => a + w.total, 0);
    if (level === "semaine") return weekDays.reduce((a, d) => a + d.total, 0);
    return dayByProject.reduce((a, d) => a + d.value, 0);
  }, [level, hoursByMonth, weekDays, dayByProject]);


  // Heures : barres empilées par projet (un segment par projet)
  const projetsAnnee = useMemo(() => [...new Set(sessionsAnnee.map((s) => s.projets?.nom ?? "Inconnu"))], [sessionsAnnee]);
  const heuresRows = useMemo(() => {
    const todayKey = iso(new Date());
    const make = (label: string, key: string, today: boolean, pred: (s: SessionHeureAvecProjet) => boolean) => {
      const row: Record<string, string | number | boolean> = { label, key, today, total: 0 };
      for (const nom of projetsAnnee) row[nom] = 0;
      let total = 0;
      for (const s of sessionsAnnee) {
        if (!pred(s)) continue;
        const nom = s.projets?.nom ?? "Inconnu";
        row[nom] = (row[nom] as number) + s.duree;
        total += s.duree;
      }
      row.total = total;
      return row;
    };
    if (level === "annee") return MOIS.map((_, i) => make(MOIS_COURT[i], String(i), i === new Date().getMonth(), (s) => new Date(s.date).getMonth() === i));
    if (level === "mois") return weeksOfMonth.map((w, i) => make(`S${i + 1}`, w.key, w.days.includes(todayKey), (s) => w.days.includes(s.date)));
    if (level === "semaine") return weekDays.map((d) => make(d.label, d.key, d.key === todayKey, (s) => s.date === d.key));
    return [];
  }, [level, sessionsAnnee, projetsAnnee, weeksOfMonth, weekDays]);
  const legendeHeures = projetsAnnee.filter((nom) => heuresRows.some((r) => Number(r[nom]) > 0));
  // Échelle ronde : paliers 2, 5, 10, 20, 40, 50, 100 h (règle de la maquette)
  const echelleHeures = (() => {
    const mx = Math.max(1, ...heuresRows.map((r) => Number(r.total)));
    const pas = [2, 5, 10, 20, 40, 50, 100].find((x) => mx / x <= 4) ?? 200;
    const max = Math.max(pas, Math.ceil((mx * 1.05) / pas) * pas);
    return { pas, max, graduations: Array.from({ length: max / pas + 1 }, (_, i) => i * pas) };
  })();
  const couleurProjet = (nom: string) => `var(--chart-${(legendeHeures.indexOf(nom) % 5) + 1})`;

  // Navigation ‹ › : bornes de l'année (janvier → aujourd'hui pour l'année en cours, sinon décembre)
  const premierJour = new Date(year, 0, 1);
  const dernierJour = isCurrentYear ? new Date() : new Date(year, 11, 31);
  const maxMois = isCurrentYear ? new Date().getMonth() : 11;
  /** Action de décalage d'une période au niveau affiché, ou null si on sort des bornes. */
  function cibleDecalage(sens: -1 | 1): (() => void) | null {
    if (level === "mois") {
      const m = hMonth + sens;
      return m < 0 || m > maxMois ? null : () => setHMonth(m);
    }
    if (level === "semaine") {
      const d = new Date(hWeek + "T00:00:00");
      d.setDate(d.getDate() + 7 * sens);
      const cle = iso(d);
      return cle < iso(lundiDe(premierJour)) || cle > iso(lundiDe(dernierJour)) ? null : () => setHWeek(cle);
    }
    if (level === "jour") {
      const d = new Date(hDay + "T00:00:00");
      d.setDate(d.getDate() + sens);
      const cle = iso(d);
      return cle < iso(premierJour) || cle > iso(dernierJour) ? null : () => { setHDay(cle); setHWeek(iso(lundiDe(d))); };
    }
    return null;
  }
  const avant = cibleDecalage(-1);
  const apres = cibleDecalage(1);

  const jourAffiche = new Date(hDay + "T00:00:00");
  const jourEstAujourdhui = hDay === iso(new Date());
  const dateJourTexte = (() => {
    const t = jourAffiche.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    return t.charAt(0).toUpperCase() + t.slice(1);
  })();
  const lundiAffiche = new Date(hWeek + "T00:00:00");
  const libellePeriode = (() => {
    if (level === "mois") return `${MOIS[hMonth]} ${year}, par semaine`;
    if (level === "semaine") {
      const fin = new Date(lundiAffiche);
      fin.setDate(lundiAffiche.getDate() + 6);
      return `Semaine ${numeroSemaine(lundiAffiche)} · ${lundiAffiche.getDate()} – ${fin.getDate()} ${MOIS[fin.getMonth()].toLowerCase()}`;
    }
    if (level === "jour") return jourEstAujourdhui ? `Aujourd'hui · ${dateJourTexte}` : dateJourTexte;
    return `Par mois en ${year}`;
  })();

  // Fil d'Ariane : année › mois › semaine › jour (chaque élément sauf le dernier remonte)
  const moisAffiche = level === "mois" ? hMonth : level === "jour" ? jourAffiche.getMonth() : lundiAffiche.getMonth();
  const filAriane: { label: string; aller?: () => void }[] = [];
  if (level !== "annee") {
    filAriane.push({ label: String(year), aller: () => setLevel(isCurrentYear ? "mois" : "annee") });
    filAriane.push({
      label: MOIS[moisAffiche],
      aller: level === "mois" ? undefined : () => { setHMonth(moisAffiche); setLevel("mois"); },
    });
    if (level === "semaine" || level === "jour") {
      filAriane.push({ label: `Sem. ${numeroSemaine(lundiAffiche)}`, aller: level === "jour" ? () => setLevel("semaine") : undefined });
    }
    if (level === "jour") {
      filAriane.push({ label: `${JOURS[(jourAffiche.getDay() + 6) % 7]} ${jourAffiche.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` });
    }
  }

  const moisAvecHeures = hoursByMonth.filter((h) => h > 0).length;
  const moyenneMensuelle = moisAvecHeures > 0 ? hoursByMonth.reduce((a, b) => a + b, 0) / moisAvecHeures : 0;

  function naviguer(sens: -1 | 1) {
    const action = sens === -1 ? avant : apres;
    action?.();
  }

  const caFixe = caHorsPrev;
  // Détail par projet pour chaque segment (même période que les totaux)
  const txDeLaPeriode = txClient.filter((t) => {
    const d = new Date(t.dp);
    return d.getFullYear() === year && (caSeg === "annee" || d.getMonth() === caMonthIdx());
  });
  const detailParProjet = (statut: string) => {
    const map = new Map<string, number>();
    for (const t of txDeLaPeriode) {
      if ((t.statut as string) !== statut) continue;
      map.set(t.projet_id, (map.get(t.projet_id) ?? 0) + t.montant);
    }
    return [...map.entries()]
      .map(([id, montant]) => ({ nom: projets.find((p) => p.id === id)?.nom ?? "Projet", montant }))
      .sort((a, b) => b.montant - a.montant);
  };
  const caPrevu = detailParProjet("previsionnel").reduce((s, d) => s + d.montant, 0);
  const previsionnel = caPrevu;
  // Échelle : l'objectif occupe ~80 % de la piste, le CA peut la dépasser
  const pct = (v: number) => `${(v / Math.max(caFixe + previsionnel, objectifPeriode, 1)) * 100}%`;

  // CA vs objectif (maquette) : 100 % = objectif ; au-delà, la barre continue après le repère, en ambre
  const caTotal = caHorsPrev + caPrevu;
  const caDepasse = objectifPeriode > 0 && caTotal > objectifPeriode;
  const echelleCA = objectifPeriode > 0 ? (caDepasse ? caTotal : objectifPeriode) : Math.max(caTotal, 1);
  const pctCA = (v: number) => `${(v / echelleCA) * 100}%`;
  const segmentsCA = (() => {
    const base = [
      { label: "CA payé", value: caPaye, className: "bg-chart-1", detail: detailParProjet("paye") },
      { label: "Facturé en attente", value: caAttente, className: "bg-chart-2", detail: detailParProjet("en_attente") },
      { label: "Signé", value: caSigne, className: "bg-chart-4", detail: detailParProjet("signe") },
      { label: "Prévisionnel", value: caPrevu, className: "", detail: detailParProjet("previsionnel") },
    ];
    // Au-delà de l'objectif : les segments sont coupés à l'objectif
    let reste = caDepasse ? objectifPeriode : Infinity;
    return base.map((seg) => {
      const affiche = Math.min(seg.value, reste);
      reste -= affiche;
      return { ...seg, affiche };
    });
  })();
  const maintenantCA = new Date();
  const moisCourantCA = maintenantCA.getMonth();
  const periodePassee = caSeg === "annee" ? year < CURRENT_YEAR : year < CURRENT_YEAR || (year === CURRENT_YEAR && caMonthIdx() < moisCourantCA);
  const periodeFuture = caSeg === "annee" ? year > CURRENT_YEAR : year > CURRENT_YEAR || (year === CURRENT_YEAR && caMonthIdx() > moisCourantCA);
  // Avancement de la période en cours (repère « à ce rythme »)
  const avancementCA = (() => {
    if (periodePassee || periodeFuture) return null;
    if (caSeg === "mois") return maintenantCA.getDate() / new Date(year, caMonthIdx() + 1, 0).getDate();
    const debut = new Date(year, 0, 1).getTime();
    const jours = (new Date(year + 1, 0, 1).getTime() - debut) / 864e5;
    return (maintenantCA.getTime() - debut) / 864e5 / jours;
  })();
  // Repère : objectif (dépassement ou période à venir), sinon avancement de la période en cours
  const repereCA = objectifPeriode <= 0
    ? null
    : caDepasse || periodeFuture
      ? objectifPeriode
      : avancementCA !== null ? avancementCA * objectifPeriode : null;
  const pourcentObjectif = (v: number) => `${Math.round((v / objectifPeriode) * 100)} %`;
  const badgeCA = objectifPeriode <= 0
    ? null
    : caDepasse
      ? { depasse: true, texte: `+${formatEuro(caTotal - objectifPeriode)} au-dessus de l'objectif (${pourcentObjectif(caTotal - objectifPeriode)})` }
      : periodePassee
        ? { depasse: false, texte: `Il manquait ${formatEuro(objectifPeriode - caTotal)} (${pourcentObjectif(objectifPeriode - caTotal)} de l'objectif)` }
        : null;

  if (loading) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <LoadingState kpis={0} rows={3} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />
      </>
    );
  }

  const yearFilter = (
    <Select value={String(year)} items={YEARS.map((y) => ({ value: String(y), label: String(y) }))} onValueChange={(v) => v && changerAnnee(Number(v))}>
      <SelectTrigger aria-label="Année" className="w-32"><SelectValue /></SelectTrigger>
      <SelectContent>
        {YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  const actions = [
    { label: "Ajouter des heures", icon: Clock, onSelect: () => setPanel("heures") },
    { label: "Nouveau devis", icon: FileText, onSelect: () => setPanel("devis") },
    { label: "Exporter un rapport", icon: Download, onSelect: () => router.push("/statistiques") },
    { label: "Simuler mon URSSAF", icon: Calculator, onSelect: () => setDialog("urssaf") },
  ];

  const projetOptions = projets.map((p) => ({ id: p.id, nom: p.nom }));
  const mm = (n: number) => formatEuro(n, { decimales: true });
  const montantSimule = parseFloat(montantUrssaf) || 0;

  return (
    <>
      <PageHeader title="Dashboard" filters={yearFilter} filtersSummary={String(year)} actions={actions} />

      <div className="grid grid-cols-1 gap-4 desk:grid-cols-12">
        {/* Heures de travail */}
        <Card className="desk:col-span-7" onKeyDown={(e) => {
          const cible = e.target as HTMLElement;
          if (isFutureYear || level === "annee" || cible.closest("[role=group]") || cible.closest("input, textarea, select")) return;
          if (e.key === "ArrowLeft") { e.preventDefault(); naviguer(-1); }
          if (e.key === "ArrowRight") { e.preventDefault(); naviguer(1); }
        }}>
          <CardHeader>
            <div>
              <CardTitle className="font-heading text-xl font-medium">Heures de travail</CardTitle>
              {isFutureYear ? (
                <CardDescription>Année à venir</CardDescription>
              ) : level === "annee" ? (
                <CardDescription>Par mois en {year}</CardDescription>
              ) : (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="size-8" aria-label="Période précédente" disabled={!avant} onClick={() => naviguer(-1)}>
                      <ChevronLeft />
                    </Button>
                    <span aria-live="polite" className="min-w-0 text-sm text-muted-foreground">{libellePeriode}</span>
                    <Button variant="ghost" size="icon" className="size-8" aria-label="Période suivante" disabled={!apres} onClick={() => naviguer(1)}>
                      <ChevronRight />
                    </Button>
                  </div>
                  <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    {filAriane.map((c, i) => (
                      <span key={`${c.label}-${i}`} className="flex items-center gap-1">
                        {i > 0 && <span aria-hidden>›</span>}
                        {c.aller ? (
                          <button type="button" onClick={c.aller} className="rounded px-1 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">{c.label}</button>
                        ) : (
                          <span aria-current="page" className="px-1 text-foreground">{c.label}</span>
                        )}
                      </span>
                    ))}
                  </nav>
                </div>
              )}
            </div>
            {isCurrentYear && (
              <CardAction>
                <Segmented
                  label="Vue des heures"
                  value={level === "annee" || level === "mois" ? "mois" : level}
                  onChange={(v) => {
                    const aujourdhui = new Date();
                    if (v === "jour") { setHDay(iso(aujourdhui)); setHWeek(iso(lundiDe(aujourdhui))); setLevel("jour"); }
                    else if (v === "semaine") { setHWeek(iso(lundiDe(aujourdhui))); setLevel("semaine"); }
                    else { setHMonth(aujourdhui.getMonth()); setLevel("mois"); }
                  }}
                  options={[
                    { value: "jour", label: "Jour" },
                    { value: "semaine", label: "Semaine" },
                    { value: "mois", label: "Mois" },
                  ]}
                />
              </CardAction>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {isFutureYear ? (
              <p className="text-sm text-muted-foreground">Pas encore d&apos;heures saisies : l&apos;année {year} n&apos;a pas commencé.</p>
            ) : (<>
            <p className="font-mono text-3xl font-medium tabular-nums">
              {formatHeures(heuresAffichees)}
              <small className="ml-2 font-sans text-base text-muted-foreground">
                {level === "jour" ? "sur la journée" : level === "semaine" ? "sur la semaine" : level === "mois" ? "sur le mois" : `sur ${year}`}
              </small>
            </p>
            {level === "annee" && moyenneMensuelle > 0 && (
              <p className="-mt-2 text-sm text-muted-foreground">Moyenne {formatHeures(moyenneMensuelle)} par mois</p>
            )}

            <div className="h-72">
              {level === "jour" ? (
                dayByProject.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune heure ce jour-là.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={dayByProject} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="90%" stroke="none">
                        {dayByProject.map((d, i) => <Cell key={d.name} fill={`var(--chart-${(i % 5) + 1})`} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatHeures(Number(v))} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={heuresRows}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={(p: unknown) => {
                        const t = p as { x: number; y: number; index: number; payload: { value: string } };
                        const ligne = heuresRows[t.index];
                        const aujourd = Boolean(ligne?.today);
                        const vide = !(Number(ligne?.total) > 0);
                        return (
                          <text x={t.x} y={t.y + 12} textAnchor="middle" fontSize={12} fontWeight={aujourd ? 700 : 400} opacity={vide ? 0.45 : 1} fill={aujourd ? "var(--foreground)" : "var(--muted-foreground)"}>
                            {t.payload.value}
                          </text>
                        );
                      }}
                    />
                    <YAxis domain={[0, echelleHeures.max]} ticks={echelleHeures.graduations} tickFormatter={(v) => `${v}h`} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip shared={false} cursor={{ fill: "var(--secondary)" }} content={(props: unknown) => <TooltipHeures {...(props as TooltipHeuresProps)} />} />
                    {level === "annee" && moyenneMensuelle > 0 && (
                      <ReferenceLine
                        y={moyenneMensuelle}
                        stroke="var(--foreground)"
                        strokeOpacity={0.35}
                        strokeDasharray="4 4"
                        label={{ value: `moy. ${formatHeures(moyenneMensuelle)}`, position: "insideTopRight", fill: "var(--foreground)", fontSize: 12 }}
                      />
                    )}
                    {legendeHeures.map((nom, i) => (
                      <Bar
                        key={nom}
                        dataKey={nom}
                        stackId="heures"
                        fill={couleurProjet(nom)}
                        radius={i === legendeHeures.length - 1 ? 3 : 0}
                        onClick={(d: unknown) => {
                          const ligne = (d as { payload?: { key?: string; total?: number } }).payload;
                          const key = ligne?.key;
                          if (!key) return;
                          if (level === "annee" && !(Number(ligne?.total) > 0)) return; // mois sans heures non cliquable
                          if (level === "annee") { setHMonth(Number(key)); setLevel("mois"); }
                          else if (level === "mois") { setHWeek(key); setLevel("semaine"); }
                          else if (level === "semaine") { setHDay(key); setLevel("jour"); }
                        }}
                      >
                        {i === legendeHeures.length - 1 && (
                          <LabelList
                            position="top"
                            content={(props: unknown) => {
                              const p = props as { x?: number; y?: number; width?: number; index?: number };
                              const row = heuresRows[p.index ?? -1];
                              if (!row || Number(row.total) <= 0) return null;
                              return (
                                <text x={(p.x ?? 0) + (p.width ?? 0) / 2} y={(p.y ?? 0) - 6} textAnchor="middle" fill="var(--foreground)" fontSize={12}>
                                  {formatHeures(Number(row.total))}
                                </text>
                              );
                            }}
                          />
                        )}
                      </Bar>
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <p className="text-center text-sm text-muted-foreground">
              {level === "annee" && "Clique sur un mois pour voir le détail par semaine."}
              {level === "mois" && "Clique sur une semaine pour voir le détail par jour."}
              {level === "semaine" && "Clique sur un jour pour voir sa répartition."}
              {level === "jour" && "Répartition par projet pour ce jour."}
            </p>
            {level !== "jour" && legendeHeures.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {legendeHeures.map((nom) => (
                  <li key={nom} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: couleurProjet(nom) }} aria-hidden />{nom}</li>
                ))}
              </ul>
            )}
</>)}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4 desk:col-span-5 desk:grid-cols-2">
          {/* Chiffre d'affaires vs objectif */}
          <Card className="desk:col-span-2">
            <CardHeader>
              <div>
                <CardTitle className="font-heading text-xl font-medium">Chiffre d&apos;affaire VS objectif</CardTitle>
                <CardDescription>
                  {caSeg === "annee"
                    ? `Cumul annuel${year !== CURRENT_YEAR ? ` · ${year}` : ""}`
                    : `${MOIS[caMonthIdx()]}${year !== CURRENT_YEAR ? ` ${year}` : ""}`}
                </CardDescription>
              </div>
              <CardAction className="flex items-center gap-2">
                <Segmented label="Échelle du CA" value={caSeg} onChange={setCaSeg} options={[{ value: "mois", label: "Mois" }, { value: "annee", label: "Année" }]} />
                <Button variant="ghost" size="icon" aria-label="Voir le détail du chiffre d'affaire" onClick={() => setDialog("ca")}><Eye /></Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="font-mono text-3xl font-medium tabular-nums">{formatEuro(caTotal)}</p>
              <div className="flex flex-col gap-2">
                <div className="relative h-[26px]">
                  <div className="flex h-full rounded-sm bg-background ring-1 ring-border">
                    {segmentsCA.map((seg) =>
                      seg.affiche > 0 ? (
                        <div
                          key={seg.label}
                          className={cn("group/seg relative h-full first:rounded-l-sm last:rounded-r-sm", seg.className)}
                          style={{ width: pctCA(seg.affiche), ...(seg.className === "" ? { background: "color-mix(in oklab, var(--chart-3) 45%, var(--card))" } : {}) }}
                        >
                          <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden min-w-48 -translate-x-1/2 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md group-hover/seg:block">
                            <div className="flex items-center justify-between gap-4 border-b border-border pb-1.5">
                              <span className="text-muted-foreground">{seg.label}</span>
                              <span className="font-mono tabular-nums">{formatEuro(seg.value, { decimales: true })}</span>
                            </div>
                            <ul className="mt-1.5 flex flex-col gap-1">
                              {seg.detail.map((d) => (
                                <li key={d.nom} className="flex items-center justify-between gap-4">
                                  <span className="truncate">{d.nom}</span>
                                  <span className="font-mono tabular-nums">{formatEuro(d.montant, { decimales: true })}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ) : null
                    )}
                    {caDepasse && <div className="h-full rounded-r-sm bg-warning" style={{ width: pctCA(caTotal - objectifPeriode) }} aria-hidden />}
                  </div>
                  {repereCA !== null && (
                    <div
                      className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-sm bg-foreground"
                      style={{ left: pctCA(repereCA) }}
                      role="img"
                      aria-label={`Repère ${formatEuro(repereCA)}`}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">{objectifPeriode > 0 ? `Objectif ${formatEuro(objectifPeriode)}` : "Objectif non défini"}</span>
                  {badgeCA && (
                    <span className={cn("rounded-full px-3 py-1 text-xs font-medium", badgeCA.depasse ? "bg-warning/15 text-warning" : "bg-secondary text-foreground")}>
                      {badgeCA.texte}
                    </span>
                  )}
                </div>
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {segmentsCA.map((seg) => (
                  <li key={seg.label} className="flex items-center gap-1.5">
                    <span className={cn("size-2.5 rounded-sm", seg.className)} style={seg.className === "" ? { background: "color-mix(in oklab, var(--chart-3) 45%, var(--card))" } : undefined} aria-hidden />
                    {seg.label}
                  </li>
                ))}
                {caDepasse && (
                  <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning" aria-hidden />Au-delà de l&apos;objectif</li>
                )}
              </ul>
            </CardContent>
          </Card>

          {/* Solde Qonto : année en cours seulement */}
          {isCurrentYear && (
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="font-heading text-xl font-medium">Solde Qonto</CardTitle>
                  <CardDescription>{soldeUpdatedAt ? `Mis à jour à ${new Date(soldeUpdatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "Non synchronisé"}</CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" aria-label="Voir le détail du solde" onClick={() => setDialog("solde")}><Eye /></Button>
                  <Button variant="ghost" size="icon" aria-label="Synchroniser Qonto" disabled={syncing} onClick={async () => {
                    setSyncing(true);
                    try {
                      const res = await fetch("/api/qonto/sync", { method: "POST" });
                      const data = await res.json();
                      if (!res.ok || !data.success) toast.error("Synchronisation impossible", { description: data?.error ?? "Erreur" });
                      else { toast.success("Solde mis à jour"); fetchData(); }
                    } catch { toast.error("Erreur réseau"); }
                    finally { setSyncing(false); }
                  }}><RefreshCw className={cn(syncing && "animate-spin")} /></Button>
                  <Button variant="ghost" size="icon" aria-label="Ouvrir Qonto" onClick={() => router.push("/parametres/qonto")}><ExternalLink /></Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-3xl font-medium tabular-nums">{formatEuro(soldeCompte, { decimales: true })}</p>
              </CardContent>
            </Card>
          )}

        {/* Salaire mensuel net */}
          <Card className={cn(!isCurrentYear && "desk:col-span-2")}>
            <CardHeader>
              <div>
                <CardTitle className="font-heading text-xl font-medium">Salaire mensuel net</CardTitle>
                <CardDescription>
                  {caSeg === "mois"
                    ? `${MOIS[caMonthIdx()]} ${year} · net du mois`
                    : isCurrentYear ? `Projection ${year} · 12 mois` : `Moyenne sur l'année ${year}, définitive`}
                </CardDescription>
              </div>
              <CardAction className="flex items-center gap-2">
                <Segmented
                  label="Salaire net : actuel ou prévisionnel"
                  value={salaireTab}
                  onChange={(v) => setSalaireTab(v)}
                  options={[
                    { value: "actuel", label: "Actuel" },
                    { value: "previsionnel", label: "Prévisionnel" },
                  ]}
                />
                <Button variant="ghost" size="icon" aria-label="Voir le détail du salaire" onClick={() => setDialog("salaire")}>
                  <Eye />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="font-mono text-3xl font-medium tabular-nums">
                <Amount value={netAffiche} />
                <small className="ml-2 font-sans text-base text-muted-foreground">/ mois</small>
              </p>
              <dl className="grid grid-cols-2 gap-4 border-t border-border pt-3 text-sm">
                <div><dt className="text-muted-foreground">Écart vs objectif</dt><dd className={cn("font-mono tabular-nums", netObjectif !== null && netAffiche - netObjectif < 0 && "text-warning")}>{netObjectif === null ? "—" : `${formatEuro(netAffiche - netObjectif)} / mois`}</dd></div>
                <div><dt className="text-muted-foreground">Objectif</dt><dd className="font-mono tabular-nums">{netObjectif === null ? "non défini" : <Amount value={netObjectif} />}</dd></div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      <SemaineCalendrierCard />

      <SidePanel open={panel === "heures"} onOpenChange={(o) => setPanel(o ? "heures" : null)} title="Ajouter des heures" description="Une session de travail sur un projet.">
        <AddHeuresForm projets={projetOptions} onSaved={() => { setPanel(null); fetchData(); }} />
      </SidePanel>

      <SidePanel open={panel === "devis"} onOpenChange={(o) => setPanel(o ? "devis" : null)} title="Nouveau devis" description="Renseigne le projet, le volume et le TJM.">
        <CreateDevisForm projets={projetOptions} onSaved={() => { setPanel(null); fetchData(); }} />
      </SidePanel>

      <DetailDialog
        open={dialog === "urssaf"}
        onOpenChange={(o) => setDialog(o ? "urssaf" : null)}
        title="Simuler mon URSSAF"
        description="Entre un montant encaissé, je décompose."
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sim-montant">Montant encaissé (€)</Label>
            <Input id="sim-montant" type="number" inputMode="decimal" min={0} step="0.01" value={montantUrssaf} onChange={(e) => setMontantUrssaf(e.target.value)} />
          </div>
          <dl className="flex flex-col gap-2 rounded-xl border border-border p-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">URSSAF ({(tauxUrssaf * 100).toFixed(1)} %)</dt><dd className="tabular-nums">−{mm(montantSimule * tauxUrssaf)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Impôts ({(tauxImpots * 100).toFixed(1)} %)</dt><dd className="tabular-nums">−{mm(montantSimule * tauxImpots)}</dd></div>
            <div className="flex justify-between font-medium"><dt>Net</dt><dd className="tabular-nums">{mm(montantSimule * coef)}</dd></div>
          </dl>
        </div>
      </DetailDialog>

      <DetailDialog
        open={dialog === "salaire"}
        onOpenChange={(o) => setDialog(o ? "salaire" : null)}
        title="Salaire mensuel net"
        description={isCurrentYear ? "Projection sur l'année, nette d'URSSAF et de frais." : `Moyenne mensuelle sur l'année ${year}, définitive.`}
      >
        {isCurrentYear ? (
          <div className="overflow-hidden rounded-xl border border-border text-sm">
            <table className="w-full">
              <thead className="bg-secondary text-left text-muted-foreground">
                <tr><th className="px-3 py-2 font-normal">Sur l&apos;année {year}</th><th className="px-3 py-2 text-right font-normal">Hors prév.</th><th className="px-3 py-2 text-right font-normal">Avec prév.</th></tr>
              </thead>
              <tbody className="tabular-nums">
                <tr className="border-t border-border"><td className="px-3 py-2">CA de l&apos;année</td><td className="px-3 py-2 text-right">{mm(caAnnee)}</td><td className="px-3 py-2 text-right">{mm(caAnnee + prevu)}</td></tr>
                <tr className="border-t border-border"><td className="px-3 py-2">URSSAF ({(tauxUrssaf * 100).toFixed(1)} %)</td><td className="px-3 py-2 text-right text-destructive">−{mm(caAnnee * tauxUrssaf)}</td><td className="px-3 py-2 text-right text-destructive">−{mm((caAnnee + prevu) * tauxUrssaf)}</td></tr>
                <tr className="border-t border-border"><td className="px-3 py-2">Frais (12 mois)</td><td className="px-3 py-2 text-right text-destructive">−{mm(fraisMensuels * 12)}</td><td className="px-3 py-2 text-right text-destructive">−{mm(fraisMensuels * 12)}</td></tr>
                <tr className="border-t border-border font-medium"><td className="px-3 py-2">Net par mois</td><td className="px-3 py-2 text-right">{mm(netHorsPrev)}</td><td className="px-3 py-2 text-right">{mm(netAvecPrev)}</td></tr>
                <tr className="border-t border-border text-muted-foreground"><td className="px-3 py-2">Objectif</td><td colSpan={2} className="px-3 py-2 text-right">{netObjectif === null ? "non défini" : `${mm(netObjectif)} / mois`}</td></tr>
              </tbody>
            </table>
          </div>
        ) : (
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">CA de l&apos;année</dt><dd className="tabular-nums">{mm(caAnnee)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Salaire net {caSeg === "mois" ? "du mois" : "moyen par mois"}</dt><dd className="tabular-nums">{mm(netPeriode)}</dd></div>
            <div className="flex justify-between font-medium"><dt>Net équivalent à l&apos;objectif</dt><dd className="tabular-nums">{netObjectif === null ? "non défini" : mm(netObjectif)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Écart</dt><dd className="tabular-nums">{netObjectif === null ? "—" : `${formatEuro(netPeriode - netObjectif, { decimales: true })} / mois`}</dd></div>
          </dl>
        )}
      </DetailDialog>

      <DetailDialog open={dialog === "ca"} onOpenChange={(o) => setDialog(o ? "ca" : null)} title="Chiffre d'affaire VS objectif" description={caSeg === "annee" ? `Cumul annuel ${year}` : `${MOIS[caMonthIdx()]} ${year}`}>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">CA payé</dt><dd className="tabular-nums">{mm(caPaye)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Facturé</dt><dd className="tabular-nums">{mm(caAttente)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Signé</dt><dd className="tabular-nums">{mm(caSigne)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Prévisionnel</dt><dd className="tabular-nums">{mm(previsionnel)}</dd></div>
          <div className="flex justify-between border-t border-border pt-2 font-medium"><dt>Objectif</dt><dd className="tabular-nums">{objectifPeriode > 0 ? mm(objectifPeriode) : "non défini"}</dd></div>
        </dl>
      </DetailDialog>

      <DetailDialog open={dialog === "solde"} onOpenChange={(o) => setDialog(o ? "solde" : null)} title="Solde Qonto" description="Ce qui reste une fois les provisions mises de côté.">
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Solde du compte</dt><dd className="tabular-nums">{mm(soldeCompte)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Provisions</dt><dd className="tabular-nums text-destructive">−{mm(totalProvisions)}</dd></div>
          <div className="flex justify-between border-t border-border pt-2 font-medium"><dt>Solde disponible</dt><dd className="tabular-nums">{mm(soldeDisponible)}</dd></div>
        </dl>
      </DetailDialog>
    </>
  );
}

interface TooltipHeuresProps {
  active?: boolean;
  label?: string;
  payload?: { dataKey?: string | number; name?: string; value?: number | string; color?: string; fill?: string }[];
}

/** Tooltip des heures : seules les catégories non nulles de la colonne survolée sont listées. */
function TooltipHeures({ active, label, payload }: TooltipHeuresProps) {
  if (!active || !payload) return null;
  const lignes = payload.filter((p) => Number(p.value ?? 0) > 0);
  if (lignes.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      {label && <p className="mb-1 font-medium">{label}</p>}
      <ul className="flex flex-col gap-1">
        {lignes.map((p) => (
          <li key={String(p.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-muted-foreground">
              <i className="size-2 rounded-full" style={{ background: p.color ?? p.fill }} aria-hidden />
              {p.name ?? String(p.dataKey)}
            </span>
            <span className="tabular-nums text-foreground">{formatHeures(Number(p.value))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
