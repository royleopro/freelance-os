"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Projet, Devis, TransactionCA, SessionHeureAvecProjet, Parametre, Objectif, Provision } from "@/lib/types";
import { formatEuro, formatHeures } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Calculator, Clock, Download, Eye, ExternalLink, FileText, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2023 }, (_, i) => 2024 + i);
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
  const objectifNetMensuel = getParam(parametres, "objectif_net_mensuel", 2000);
  const soldeCompte = getParam(parametres, "solde_compte_pro", 0);
  const soldeUpdatedAt = parametres.find((p) => p.cle === "solde_compte_pro")?.updated_at ?? null;
  const isCurrentYear = year === CURRENT_YEAR;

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
  const prevu = Math.max(0, (objectifs.filter((o) => o.annee === year && o.mois !== 0).reduce((s, o) => s + o.ca_cible, 0)) - caAnnee);
  const netHorsPrev = netMensuel(caAnnee);
  const netAvecPrev = netMensuel(caAnnee + prevu);
  const netObjectif = objectifNetMensuel;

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
    if (level === "annee" || level === "mois") return hoursByMonth.reduce((a, b) => a + b, 0);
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
  const couleurProjet = (nom: string) => `var(--chart-${(legendeHeures.indexOf(nom) % 5) + 1})`;

  const caFixe = caHorsPrev;
  const previsionnel = Math.max(0, objectifPeriode - caFixe);
  const caTotalBarre = Math.max(objectifPeriode, caFixe, 1);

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
    <Select value={String(year)} items={YEARS.map((y) => ({ value: String(y), label: String(y) }))} onValueChange={(v) => v && setYear(Number(v))}>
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
        <Card className="desk:col-span-7">
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="font-heading text-xl font-medium">Heures de travail</CardTitle>
              <CardDescription>
                {level === "annee" && `Par mois · ${year}`}
                {level === "mois" && `${MOIS[hMonth]} ${year} · par semaine`}
                {level === "semaine" && (() => {
                  const d = new Date(hWeek + "T00:00:00");
                  const fin = new Date(d);
                  fin.setDate(d.getDate() + 6);
                  return `Semaine ${numeroSemaine(d)} · ${d.getDate()} – ${fin.getDate()} ${MOIS[fin.getMonth()].toLowerCase()}`;
                })()}
                {level === "jour" && new Date(hDay + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
              </CardDescription>
            </div>
            <Segmented
              label="Vue des heures"
              value={level === "annee" || level === "mois" ? "mois" : level}
              onChange={(v) => {
                if (v === "jour") setLevel("jour");
                else if (v === "semaine") setLevel("semaine");
                else setLevel(isCurrentYear ? "mois" : "annee");
              }}
              options={[
                { value: "jour", label: "Jour" },
                { value: "semaine", label: "Semaine" },
                { value: "mois", label: "Mois" },
              ]}
            />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="font-mono text-3xl font-medium tabular-nums">
              {formatHeures(heuresAffichees)}
              <small className="ml-2 font-sans text-base text-muted-foreground">
                {level === "jour" ? "sur la journée" : level === "semaine" ? "sur la semaine" : level === "mois" ? "sur le mois" : "sur l'année"}
              </small>
            </p>

            <div className="h-72">
              {level === "jour" ? (
                dayByProject.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune heure ce jour-là.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={dayByProject} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="90%" stroke="none">
                        {dayByProject.map((d) => <Cell key={d.name} fill={couleurProjet(d.name)} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatHeures(Number(v))} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={heuresRows}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `${v}h`} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "var(--secondary)" }} formatter={(v, nom) => [formatHeures(Number(v)), String(nom)]} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    {legendeHeures.map((nom, i) => (
                      <Bar
                        key={nom}
                        dataKey={nom}
                        stackId="heures"
                        fill={couleurProjet(nom)}
                        radius={i === legendeHeures.length - 1 ? 3 : 0}
                        onClick={(d: unknown) => {
                          const key = (d as { payload?: { key?: string } }).payload?.key;
                          if (!key) return;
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
              {level === "annee" && "Cliquez sur un mois pour voir le détail par semaine."}
              {level === "mois" && "Cliquez sur une semaine pour voir le détail par jour."}
              {level === "semaine" && "Cliquez sur un jour pour voir sa répartition."}
              {level === "jour" && "Répartition par projet pour ce jour."}
            </p>
            {level !== "jour" && legendeHeures.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {legendeHeures.map((nom) => (
                  <li key={nom} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: couleurProjet(nom) }} aria-hidden />{nom}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4 desk:col-span-5 desk:grid-cols-2">
          {/* Chiffre d'affaires vs objectif */}
          <Card className="desk:col-span-2">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="font-heading text-xl font-medium">Chiffre d&apos;affaire VS objectif</CardTitle>
                <CardDescription>{caSeg === "annee" ? "Cumul annuel" : MOIS[caMonthIdx()]}</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Segmented label="Échelle du CA" value={caSeg} onChange={setCaSeg} options={[{ value: "mois", label: "Mois" }, { value: "annee", label: "Année" }]} />
                <Button variant="ghost" size="icon" aria-label="Voir le détail du chiffre d'affaire" onClick={() => setDialog("ca")}><Eye /></Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="font-mono text-3xl font-medium tabular-nums">{formatEuro(caHorsPrev)}</p>
              <div className="relative h-4 overflow-visible rounded-md bg-background">
                <div className="flex h-full overflow-hidden rounded-md">
                  <div className="h-full bg-chart-1" style={{ width: `${(caPaye / caTotalBarre) * 100}%` }} title="CA payé" />
                  <div className="h-full bg-chart-2" style={{ width: `${(caAttente / caTotalBarre) * 100}%` }} title="Facturé en attente" />
                  <div className="h-full bg-chart-4" style={{ width: `${(caSigne / caTotalBarre) * 100}%` }} title="Signé" />
                  <div className="h-full" style={{ width: `${(previsionnel / caTotalBarre) * 100}%`, background: "color-mix(in oklab, var(--chart-3) 45%, var(--card))" }} title="Prévisionnel" />
                </div>
                {objectifPeriode > 0 && (
                  <div className="absolute -inset-y-1 w-1 rounded-sm bg-foreground" style={{ left: `calc(${(objectifPeriode / caTotalBarre) * 100}% - 2px)` }} aria-hidden />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>Objectif {objectifPeriode > 0 ? formatEuro(objectifPeriode) : "non défini"}</span>
                {pctObjectif !== null && <span className="rounded-full bg-secondary px-3 py-1 text-xs">{pctObjectif} % de l&apos;objectif</span>}
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-1" aria-hidden />CA payé</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-2" aria-hidden />Facturé en attente</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-4" aria-hidden />Signé</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: "color-mix(in oklab, var(--chart-3) 45%, var(--card))" }} aria-hidden />Prévisionnel</li>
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
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="font-heading text-xl font-medium">Salaire mensuel net</CardTitle>
                <CardDescription>{isCurrentYear ? `Projection ${year} · 12 mois` : `Moyenne sur l'année ${year}, définitive`}</CardDescription>
              </div>
              <Button variant="ghost" size="icon" aria-label="Voir le détail du salaire" onClick={() => setDialog("salaire")}>
                <Eye />
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="font-mono text-3xl font-medium tabular-nums">
                {isCurrentYear ? <Amount value={netHorsPrev} /> : <Amount value={netMensuel(caAnnee)} />}
                <small className="ml-2 font-sans text-base text-muted-foreground">/ mois</small>
              </p>
              <dl className="grid grid-cols-2 gap-4 border-t border-border pt-3 text-sm">
                {isCurrentYear ? (
                  <>
                    <div><dt className="text-muted-foreground">Avec prévisionnel</dt><dd className="font-mono tabular-nums"><Amount value={netAvecPrev} /></dd></div>
                    <div><dt className="text-muted-foreground">Objectif</dt><dd className="font-mono tabular-nums"><Amount value={netObjectif} /></dd></div>
                  </>
                ) : (
                  <>
                    <div><dt className="text-muted-foreground">Écart vs objectif</dt><dd className={cn("font-mono tabular-nums", netMensuel(caAnnee) - netObjectif < 0 && "text-warning")}>{formatEuro(netMensuel(caAnnee) - netObjectif)} / mois</dd></div>
                    <div><dt className="text-muted-foreground">Objectif</dt><dd className="font-mono tabular-nums"><Amount value={netObjectif} /></dd></div>
                  </>
                )}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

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
                <tr className="border-t border-border text-muted-foreground"><td className="px-3 py-2">Objectif</td><td colSpan={2} className="px-3 py-2 text-right">{mm(netObjectif)} / mois</td></tr>
              </tbody>
            </table>
          </div>
        ) : (
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">CA de l&apos;année</dt><dd className="tabular-nums">{mm(caAnnee)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Salaire net moyen par mois</dt><dd className="tabular-nums">{mm(netMensuel(caAnnee))}</dd></div>
            <div className="flex justify-between font-medium"><dt>Net équivalent à l&apos;objectif</dt><dd className="tabular-nums">{mm(netObjectif)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Écart</dt><dd className="tabular-nums">{formatEuro(netMensuel(caAnnee) - netObjectif, { decimales: true })} / mois</dd></div>
          </dl>
        )}
      </DetailDialog>

      <DetailDialog open={dialog === "ca"} onOpenChange={(o) => setDialog(o ? "ca" : null)} title="Chiffre d'affaire VS objectif" description={caSeg === "annee" ? `Cumul annuel ${year}` : `${MOIS[caMonthIdx()]} ${year}`}>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">CA payé</dt><dd className="tabular-nums">{mm(caPaye)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Facturé en attente</dt><dd className="tabular-nums">{mm(caAttente)}</dd></div>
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
