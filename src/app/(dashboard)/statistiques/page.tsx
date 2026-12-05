"use client";

import { varCouleurProjet } from "@/lib/projet-couleur";
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Amount } from "@/components/amount";
import { createClient } from "@/lib/supabase/client";
import type {
  Projet,
  Devis,
  TransactionCA,
  SessionHeureAvecProjet,
  Parametre,
  Objectif,
} from "@/lib/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DetailDialog } from "@/components/detail-dialog";
import { joursFactures } from "@/lib/jours-factures";
import { capaciteCdi, equivalentTempsPlein } from "@/lib/etp";
import { ArrowDownRight, ArrowUpRight, Eye } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented } from "@/components/segmented";
import { formatHeures as fh2 } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { KpiGrid, KpiCard } from "@/components/kpi-card";
import { MOIS_LABELS, MOIS_LABELS_SHORT, anneeDe, indexMois, moisDe, pad2, plageIso, plageLabel, plageMois, plagePrecedente, plageSlug, presetsPlages, plageEgale, type Plage } from "./periodes";
import { PeriodePicker } from "@/components/periode-picker";
import { PeriodeMoisForm } from "./periode-mois-form";
import { CaCumuleChart, type MoisCumul } from "./ca-cumule-chart";



const PROJECT_COLORS: Array<[number, number, number]> = [
  [10, 207, 131],
  [46, 138, 255],
  [239, 159, 39],
  [239, 68, 68],
  [147, 51, 234],
  [156, 163, 175],
];

function formatEuro(n: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatEuroCompact(n: number) {
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}k€`;
  return `${Math.round(n)}€`;
}

function formatHeures(h: number) {
  return `${h.toFixed(1)} h`;
}

function getParamNum(params: Parametre[], cle: string, fallback: number): number {
  const p = params.find((p) => p.cle === cle);
  return p ? parseFloat(p.valeur) || fallback : fallback;
}

function trunc(s: string, n = 32): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

export default function RapportPage() {
  const [loading, setLoading] = useState(true);
  const [projets, setProjets] = useState<Projet[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [sessions, setSessions] = useState<SessionHeureAvecProjet[]>([]);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [objectifs, setObjectifs] = useState<Objectif[]>([]);
  const [devis, setDevis] = useState<Devis[]>([]);
  const [exporting, setExporting] = useState(false);
  const [includeValeurTemps, setIncludeValeurTemps] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const now = useMemo(() => new Date(), []);
  const [plage, setPlage] = useState<Plage>(() => ({ s: indexMois(now.getFullYear(), 0), e: indexMois(now.getFullYear(), 11) }));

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

      const [projetsRes, identitesRes, txRes, sessRes, paramRes, objRes, devisRes] = await Promise.all([
        supabase.from("projets_with_ca").select("*"),
        supabase.from("projets").select("id, couleur, icone"),
        supabase.from("transactions_ca").select("*"),
        fetchAllSessions(),
        supabase.from("parametres").select("*"),
        supabase.from("objectifs").select("*"),
        supabase.from("devis").select("*"),
      ]);

      // Couleur et icône viennent de la table projets (la vue ne les contient pas)
      const identites = new Map((identitesRes.data ?? []).map((i) => [i.id as string, i]));
      setProjets(((projetsRes.data as Projet[]) ?? []).map((p) => ({ ...p, couleur: identites.get(p.id)?.couleur ?? null, icone: identites.get(p.id)?.icone ?? null })));
      setTransactions((txRes.data as TransactionCA[]) ?? []);
      setSessions(sessRes.data ?? []);
      setParametres((paramRes.data as Parametre[]) ?? []);
      setObjectifs((objRes.data as Objectif[]) ?? []);
      setDevis((devisRes.data as Devis[]) ?? []);
    } catch {
      toast.error("Erreur de chargement des données");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const { start: periodStart, end: periodEnd } = useMemo(() => plageIso(plage), [plage]);

  const label = plageLabel(plage);

  const clientProjetIds = useMemo(
    () => new Set(projets.filter((p) => p.type === "client").map((p) => p.id)),
    [projets]
  );

  // TJM par projet via devis signés
  const tjmParProjet = useMemo(() => {
    const map = new Map<string, number>();
    const sorted = [...devis]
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
  }, [devis]);

  // ═══ Section 1 — CA ═══
  const txInPeriod = useMemo(() => {
    return transactions.filter((t) => {
      if (!clientProjetIds.has(t.projet_id)) return false;
      const d = t.date_paiement ?? t.date;
      return d >= periodStart && d <= periodEnd;
    });
  }, [transactions, clientProjetIds, periodStart, periodEnd]);

  const caPaye = useMemo(
    () =>
      txInPeriod.filter((t) => t.statut === "paye").reduce((s, t) => s + t.montant, 0),
    [txInPeriod]
  );
  const caSigne = useMemo(
    () =>
      txInPeriod
        .filter((t) => t.statut === "signe" || t.statut === "en_attente")
        .reduce((s, t) => s + t.montant, 0),
    [txInPeriod]
  );
  const tauxUrssaf = getParamNum(parametres, "taux_urssaf", 0.256);
  const tauxImpots = getParamNum(parametres, "taux_impots", 0.02);
  const coefNet = 1 - tauxUrssaf - tauxImpots;
  const netEstime = caPaye * coefNet;

  const objectifPeriode = useMemo(
    () =>
      plageMois(plage).reduce((total, i) => {
        const mensuel = objectifs.find((o) => o.annee === anneeDe(i) && o.mois === moisDe(i) + 1);
        if (mensuel) return total + mensuel.ca_cible;
        const annuel = objectifs.find((o) => o.annee === anneeDe(i) && o.mois === 0);
        return total + (annuel ? annuel.ca_cible / 12 : 0);
      }, 0),
    [objectifs, plage]
  );

  const pctObjectif = objectifPeriode > 0 ? (caPaye / objectifPeriode) * 100 : 0;

  // CA chart data: semaines (mois) ou mois (trimestre/année)
  const caChartData = useMemo(() => {
    const payes = txInPeriod.filter((t) => t.statut === "paye");
    const cle = (i: number) => `${anneeDe(i)}-${pad2(moisDe(i) + 1)}`;
    const mois = plageMois(plage);
    if (mois.length === 1) {
      // Un seul mois : découpage par semaine
      const i = mois[0];
      const lastDay = new Date(anneeDe(i), moisDe(i) + 1, 0).getDate();
      const ranges: Array<[number, number]> = [[1, 7], [8, 14], [15, 21], [22, 28], [29, lastDay]];
      const weeks: { label: string; value: number }[] = [];
      ranges.forEach(([from, to], k) => {
        if (from > lastDay) return;
        const realTo = Math.min(to, lastDay);
        const sum = payes
          .filter((t) => {
            const d = (t.date_paiement ?? t.date).slice(0, 10);
            const day = parseInt(d.slice(8, 10));
            return d.slice(0, 7) === cle(i) && day >= from && day <= realTo;
          })
          .reduce((acc, t) => acc + t.montant, 0);
        weeks.push({ label: `S${k + 1}`, value: sum });
      });
      return weeks;
    }
    // Plusieurs mois : découpage par mois
    return mois.map((i) => ({
      label: MOIS_LABELS_SHORT[moisDe(i)],
      value: payes
        .filter((t) => (t.date_paiement ?? t.date).slice(0, 7) === cle(i))
        .reduce((acc, t) => acc + t.montant, 0),
    }));
  }, [txInPeriod, plage]);

  // ═══ Section 2 — Heures ═══
  const sessionsInPeriod = useMemo(
    () => sessions.filter((s) => s.date >= periodStart && s.date <= periodEnd),
    [sessions, periodStart, periodEnd]
  );

  const totalHeures = sessionsInPeriod.reduce((s, x) => s + x.duree, 0);
  const heuresFacturables = sessionsInPeriod
    .filter((x) => x.facturable)
    .reduce((s, x) => s + x.duree, 0);
  const tauxFacturable =
    totalHeures > 0 ? (heuresFacturables / totalHeures) * 100 : 0;

  const heuresParProjet = useMemo(() => {
    const map = new Map<string, { nom: string; heures: number }>();
    for (const s of sessionsInPeriod) {
      if (!s.facturable) continue;
      const nom = s.projets?.nom ?? "Inconnu";
      const existing = map.get(s.projet_id);
      if (existing) existing.heures += s.duree;
      else map.set(s.projet_id, { nom, heures: s.duree });
    }
    return [...map.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.heures - a.heures);
  }, [sessionsInPeriod]);

  // Top 5 projets + Autres (pour donut)
  const donutData = useMemo(() => {
    const top5 = heuresParProjet.slice(0, 5);
    const rest = heuresParProjet.slice(5);
    const autres = rest.reduce((s, p) => s + p.heures, 0);
    const base = top5.map((p) => ({ label: p.nom, value: p.heures }));
    return autres > 0 ? [...base, { label: "Autres", value: autres }] : base;
  }, [heuresParProjet]);

  // ═══ Section 3 — Valeur temps ═══
  const valeurTempsParProjet = useMemo(() => {
    return heuresParProjet.map((p) => {
      const tjm = tjmParProjet.get(p.id) ?? 0;
      const valeur = p.heures * (tjm / 8);
      return { ...p, tjm, valeur };
    });
  }, [heuresParProjet, tjmParProjet]);

  const valeurTempsTotale = valeurTempsParProjet.reduce((s, p) => s + p.valeur, 0);

  // ═══ Export PDF (vectoriel, jsPDF uniquement) ═══
  const generatedAt = useMemo(
    () =>
      new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(now),
    [now]
  );

  async function downloadPdf() {
    setExporting(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const pdf = new jsPDF("p", "mm", "a4");

      const PAGE_W = 210;
      const PAGE_H = 297;
      const MARGIN = 20;
      const CONTENT_W = PAGE_W - 2 * MARGIN;

      const GREEN: [number, number, number] = [10, 207, 131];
      const DARK: [number, number, number] = [26, 26, 26];
      const GREY: [number, number, number] = [118, 118, 118];
      const LIGHT: [number, number, number] = [235, 235, 235];
      const BG_CARD: [number, number, number] = [250, 250, 250];

      let y = MARGIN;

      const ensureSpace = (needed: number) => {
        if (y + needed > PAGE_H - MARGIN) {
          pdf.addPage();
          y = MARGIN;
        }
      };

      // ─── Header ───
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(20);
      pdf.setTextColor(...DARK);
      pdf.text(`Rapport — ${label}`, MARGIN, y + 6);
      y += 10;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(...GREY);
      pdf.text("Léo Roy — Product Designer", MARGIN, y + 4);
      pdf.text(`Généré le ${generatedAt}`, PAGE_W - MARGIN, y + 4, {
        align: "right",
      });
      y += 8;

      pdf.setDrawColor(...LIGHT);
      pdf.setLineWidth(0.3);
      pdf.line(MARGIN, y, PAGE_W - MARGIN, y);
      y += 8;

      // ─── Helpers ───
      const sectionTitle = (txt: string) => {
        ensureSpace(12);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.setTextColor(...GREEN);
        pdf.text(txt, MARGIN, y + 4);
        y += 8;
      };

      const drawKpis = (
        kpis: { label: string; value: string; sub?: string }[]
      ) => {
        const n = kpis.length;
        const gap = 3;
        const w = (CONTENT_W - gap * (n - 1)) / n;
        const h = kpis.some((k) => k.sub) ? 22 : 18;
        ensureSpace(h + 5);
        kpis.forEach((k, i) => {
          const x = MARGIN + i * (w + gap);
          pdf.setDrawColor(...LIGHT);
          pdf.setFillColor(...BG_CARD);
          pdf.setLineWidth(0.2);
          pdf.roundedRect(x, y, w, h, 1.5, 1.5, "FD");
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(8);
          pdf.setTextColor(...GREY);
          pdf.text(k.label, x + 3, y + 5);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(13);
          pdf.setTextColor(...DARK);
          pdf.text(k.value, x + 3, y + 12);
          if (k.sub) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(7);
            pdf.setTextColor(...GREY);
            pdf.text(k.sub, x + 3, y + 18);
          }
        });
        y += h + 5;
      };

      const drawProgress = (
        label: string,
        current: number,
        target: number
      ) => {
        ensureSpace(12);
        const pct = target > 0 ? current / target : 0;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(...GREY);
        pdf.text(
          `${label} : ${formatEuro(current)} / ${formatEuro(target)}  (${(
            pct * 100
          ).toFixed(0)}%)`,
          MARGIN,
          y + 3
        );
        y += 5;
        const barH = 3;
        pdf.setFillColor(...LIGHT);
        pdf.roundedRect(MARGIN, y, CONTENT_W, barH, 1, 1, "F");
        pdf.setFillColor(...GREEN);
        const fillW = CONTENT_W * Math.max(0, Math.min(pct, 1));
        if (fillW > 0) {
          pdf.roundedRect(MARGIN, y, fillW, barH, 1, 1, "F");
        }
        y += barH + 6;
      };

      const drawBarChart = (data: { label: string; value: number }[]) => {
        if (data.length === 0) return;
        const chartH = 45;
        ensureSpace(chartH + 12);
        const maxVal = Math.max(...data.map((d) => d.value), 1);
        const gap = 3;
        const barW = (CONTENT_W - gap * (data.length - 1)) / data.length;

        // Axe horizontal
        pdf.setDrawColor(...LIGHT);
        pdf.setLineWidth(0.2);
        pdf.line(MARGIN, y + chartH, MARGIN + CONTENT_W, y + chartH);

        data.forEach((d, i) => {
          const h = (d.value / maxVal) * (chartH - 6);
          const x = MARGIN + i * (barW + gap);
          const bY = y + chartH - h;
          pdf.setFillColor(...GREEN);
          pdf.rect(x, bY, barW, h, "F");

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(7);
          pdf.setTextColor(...GREY);
          pdf.text(d.label, x + barW / 2, y + chartH + 4, { align: "center" });

          if (d.value > 0) {
            pdf.setFontSize(7);
            pdf.setTextColor(...DARK);
            pdf.text(formatEuroCompact(d.value), x + barW / 2, bY - 1.2, {
              align: "center",
            });
          }
        });
        y += chartH + 10;
      };

      const drawDonut = (segments: { label: string; value: number }[]) => {
        const total = segments.reduce((s, x) => s + x.value, 0);
        if (total === 0) return;
        const donutH = 55;
        ensureSpace(donutH);

        const cx = MARGIN + 25;
        const cy = y + 25;
        const r = 22;
        const rInner = 12;
        let startAngle = -Math.PI / 2;

        segments.forEach((seg, i) => {
          const color = PROJECT_COLORS[i % PROJECT_COLORS.length];
          const portion = seg.value / total;
          const endAngle = startAngle + portion * Math.PI * 2;
          const steps = Math.max(6, Math.ceil(portion * 80));
          pdf.setFillColor(...color);
          for (let k = 0; k < steps; k++) {
            const a1 = startAngle + ((endAngle - startAngle) * k) / steps;
            const a2 =
              startAngle + ((endAngle - startAngle) * (k + 1)) / steps;
            const x1 = cx + Math.cos(a1) * r;
            const y1 = cy + Math.sin(a1) * r;
            const x2 = cx + Math.cos(a2) * r;
            const y2 = cy + Math.sin(a2) * r;
            pdf.triangle(cx, cy, x1, y1, x2, y2, "F");
          }
          startAngle = endAngle;
        });

        // Centre blanc (effet donut)
        pdf.setFillColor(255, 255, 255);
        pdf.circle(cx, cy, rInner, "F");

        // Légende
        const legendX = MARGIN + 55;
        let legendY = y + 4;
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        segments.forEach((seg, i) => {
          const color = PROJECT_COLORS[i % PROJECT_COLORS.length];
          pdf.setFillColor(...color);
          pdf.rect(legendX, legendY, 3, 3, "F");
          pdf.setTextColor(...DARK);
          const pct = ((seg.value / total) * 100).toFixed(0);
          pdf.text(
            `${trunc(seg.label, 28)}  —  ${seg.value.toFixed(1)} h  (${pct}%)`,
            legendX + 5,
            legendY + 2.5
          );
          legendY += 6;
        });

        y += donutH;
      };

      const drawTable = (
        headers: string[],
        rows: string[][],
        aligns: ("l" | "r")[],
        colRatios?: number[]
      ) => {
        const rowH = 6;
        const n = headers.length;
        const ratios = colRatios ?? new Array(n).fill(1);
        const sumRatios = ratios.reduce((s, r) => s + r, 0);
        const colWidths = ratios.map((r) => (CONTENT_W * r) / sumRatios);
        const colX = colWidths.map((_, i) =>
          colWidths.slice(0, i).reduce((s, w) => s + w, MARGIN)
        );

        ensureSpace(rowH * (rows.length + 1) + 4);

        // Header
        pdf.setFillColor(...LIGHT);
        pdf.rect(MARGIN, y, CONTENT_W, rowH, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(...DARK);
        headers.forEach((h, i) => {
          const align = aligns[i];
          const x =
            align === "r" ? colX[i] + colWidths[i] - 2 : colX[i] + 2;
          pdf.text(h, x, y + 4, { align: align === "r" ? "right" : "left" });
        });
        y += rowH;

        // Rows
        pdf.setFont("helvetica", "normal");
        rows.forEach((row, ri) => {
          if (y + rowH > PAGE_H - MARGIN) {
            pdf.addPage();
            y = MARGIN;
          }
          if (ri % 2 === 0) {
            pdf.setFillColor(248, 248, 248);
            pdf.rect(MARGIN, y, CONTENT_W, rowH, "F");
          }
          pdf.setTextColor(...DARK);
          row.forEach((cell, ci) => {
            const align = aligns[ci];
            const x =
              align === "r" ? colX[ci] + colWidths[ci] - 2 : colX[ci] + 2;
            pdf.text(cell, x, y + 4, {
              align: align === "r" ? "right" : "left",
            });
          });
          y += rowH;
        });
        y += 4;
      };

      // ─── Section 1 — CA ───
      sectionTitle("1. Chiffre d'affaires");
      drawKpis([
        { label: "CA payé", value: formatEuro(caPaye) },
        { label: "CA signé", value: formatEuro(caSigne) },
        {
          label: "Net estimé après taxes",
          value: formatEuro(netEstime),
          sub: `URSSAF ${(tauxUrssaf * 100).toFixed(1)}% + impôts ${(
            tauxImpots * 100
          ).toFixed(1)}%`,
        },
      ]);
      if (objectifPeriode > 0) {
        drawProgress("Objectif de la période", caPaye, objectifPeriode);
      }
      drawBarChart(caChartData);

      // ─── Section 2 — Heures ───
      sectionTitle("2. Heures");
      drawKpis([
        { label: "Total heures", value: formatHeures(totalHeures) },
        { label: "Heures facturables", value: formatHeures(heuresFacturables) },
        { label: "Taux facturable", value: `${tauxFacturable.toFixed(0)}%` },
      ]);

      if (donutData.length > 0) {
        drawDonut(donutData);
      }

      if (heuresParProjet.length > 0) {
        drawTable(
          ["Projet", "Heures facturables", "% du total"],
          heuresParProjet.map((p) => [
            trunc(p.nom, 40),
            formatHeures(p.heures),
            heuresFacturables > 0
              ? `${((p.heures / heuresFacturables) * 100).toFixed(0)}%`
              : "—",
          ]),
          ["l", "r", "r"],
          [2, 1, 1]
        );
      }

      // ─── Section 3 — Valeur temps (si toggle) ───
      if (includeValeurTemps) {
        sectionTitle("3. Valeur temps facturable");
        drawKpis([
          {
            label: "Valeur temps totale",
            value: formatEuro(valeurTempsTotale),
          },
        ]);

        if (valeurTempsParProjet.length > 0) {
          drawTable(
            ["Projet", "Heures fact.", "TJM", "Valeur produite"],
            valeurTempsParProjet.map((p) => [
              trunc(p.nom, 32),
              formatHeures(p.heures),
              p.tjm > 0 ? formatEuro(p.tjm) : "—",
              formatEuro(p.valeur),
            ]),
            ["l", "r", "r", "r"],
            [2, 1, 1, 1]
          );
        }
      }

      // Footer pages
      const pageCount = pdf.getNumberOfPages();
      for (let p = 1; p <= pageCount; p++) {
        pdf.setPage(p);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);
        pdf.setTextColor(...GREY);
        pdf.text(
          `Freelance OS — Rapport ${label}`,
          MARGIN,
          PAGE_H - 10
        );
        pdf.text(`${p} / ${pageCount}`, PAGE_W - MARGIN, PAGE_H - 10, {
          align: "right",
        });
      }

      const filename = `rapport-leo-roy-${plageSlug(plage)}.pdf`;
      pdf.save(filename);
      toast.success("Rapport téléchargé");
    } catch (e) {
      console.error(e);
      toast.error("Erreur lors de l'export PDF");
    } finally {
      setExporting(false);
    }
  }

  const years = useMemo(() => {
    const set = new Set<number>();
    transactions.forEach((t) => set.add(new Date(t.date).getFullYear()));
    sessions.forEach((s) => set.add(new Date(s.date).getFullYear()));
    set.add(now.getFullYear());
    set.add(now.getFullYear() + 1);
    return [...set].sort((a, b) => b - a);
  }, [transactions, sessions, now]);
  const presets = useMemo(() => presetsPlages(now, years[years.length - 1] ?? now.getFullYear()), [now, years]);

  const caParProjet = useMemo(() => {
    const map = new Map<string, { nom: string; value: number }>();
    for (const t of txInPeriod) {
      if (t.statut !== "paye") continue;
      const nom = projets.find((p) => p.id === t.projet_id)?.nom ?? "Inconnu";
      const cur = map.get(t.projet_id) ?? { nom, value: 0 };
      cur.value += t.montant;
      map.set(t.projet_id, cur);
    }
    return [...map.entries()].sort((a, b) => b[1].value - a[1].value).map(([id, p]) => ({ id, name: p.nom, value: Math.round(p.value) }));
  }, [txInPeriod, projets]);
  const [repartition, setRepartition] = useState<"projets" | "statuts">("projets");

  const [kpiDetail, setKpiDetail] = useState<null | "jours" | "tjm" | "panier" | "objectif">(null);
  const rangeCourante = plageIso(plage);
  const clientIds = useMemo(() => new Set(projets.filter((p) => p.type === "client").map((p) => p.id)), [projets]);
  const caParStatut = useMemo(() => {
    const somme = (statut: string) => Math.round(txInPeriod.filter((t) => t.statut === statut).reduce((s, t) => s + t.montant, 0));
    return [
      { name: "CA payé", value: somme("paye") },
      { name: "Facturé en attente", value: somme("en_attente") },
      { name: "Signé", value: somme("signe") },
    ].filter((x) => x.value > 0);
  }, [txInPeriod]);
  const repartitionDonnees = repartition === "projets" ? caParProjet : caParStatut;
  const couleurDuProjetId = (id: string) => {
    const p = projets.find((x) => x.id === id);
    return p ? varCouleurProjet(p) : "var(--muted-foreground)";
  };
  const couleurStatut: Record<string, string> = {
    "CA payé": "var(--chart-1)",
    "Facturé en attente": "var(--chart-2)",
    Signé: "var(--state-signed)",
  };
  const repartitionCouleurs = repartitionDonnees.map((d) =>
    repartition === "projets" && "id" in d ? couleurDuProjetId(d.id as string) : (couleurStatut[d.name] ?? "var(--muted-foreground)"),
  );

  // ───── Période précédente (même durée) pour les variations ─────
  const plagePrec = useMemo(() => plagePrecedente(plage), [plage]);
  const rangePrec = plageIso(plagePrec);
  const dansRange = (dateIso: string, r: { start: string; end: string }) => dateIso >= r.start && dateIso <= r.end;
  const dpDe = (t: TransactionCA) => (t.date_paiement ?? t.date).slice(0, 10);

  function metriques(r: { start: string; end: string }) {
    const paiements = transactions.filter((t) => t.statut === "paye" && clientIds.has(t.projet_id) && dansRange(dpDe(t), r));
    const paye = paiements.reduce((s, t) => s + t.montant, 0);
    const nbPaiements = paiements.length;
    const fact = joursFactures(paiements, devis);
    const jours = fact.jours;
    const obj = objectifs
      .filter((o) => o.mois !== 0 && o.annee === Number(r.start.slice(0, 4)) && Number(r.start.slice(5, 7)) <= o.mois && o.mois <= Number(r.end.slice(5, 7)))
      .reduce((s, o) => s + o.ca_cible, 0);
    // Panier moyen : valeur des devis signés sur la période (date de signature, quel que soit le paiement) ÷ nombre de devis
    const devisSignes = devis.filter((d) => d.statut === "signe" && dansRange((d.date_signature ?? d.created_at).slice(0, 10), r));
    const valeurDevis = devisSignes.reduce((s, d) => s + (d.montant_total ?? 0), 0);
    const projetsDevis = new Set(devisSignes.map((d) => d.projet_id)).size;
    // Équivalent temps plein : toutes les heures saisies sur la période, rapportées à la base CDI
    const heures = sessions.filter((s) => dansRange(s.date.slice(0, 10), r)).reduce((s, x) => s + x.duree, 0);
    return {
      heures,
      etp: equivalentTempsPlein(heures, r.start, r.end),
      capaciteCdi: capaciteCdi(r.start, r.end),
      paye,
      jours,
      tjm: jours > 0 ? fact.montant / jours : null,
      nbPaiements,
      sansDevis: fact.sansDevis.length,
      panier: devisSignes.length > 0 ? valeurDevis / devisSignes.length : null,
      parPrj: projetsDevis > 0 ? valeurDevis / projetsDevis : null,
      atteint: obj > 0 ? (paye / obj) * 100 : null,
      obj,
    };
  }
  const actuelle = metriques(rangeCourante);
  const precedente = metriques(rangePrec);
  const variation = (a: number | null, b: number | null) => (a !== null && b !== null ? a - b : null);

  // ───── CA mensuel : empilé par statut, reste à faire jusqu'à l'objectif ─────
  const mensuel = useMemo(() => {
    return plageMois(plage).map((i) => {
      const annee = anneeDe(i);
      const mois = moisDe(i) + 1;
      const key = `${annee}-${pad2(mois)}`;
      const tx = transactions.filter((t) => clientIds.has(t.projet_id) && dpDe(t).slice(0, 7) === key);
      const paye = tx.filter((t) => t.statut === "paye").reduce((acc, t) => acc + t.montant, 0);
      const attente = tx.filter((t) => t.statut === "en_attente").reduce((acc, t) => acc + t.montant, 0);
      const signe = tx.filter((t) => t.statut === "signe").reduce((acc, t) => acc + t.montant, 0);
      const objMois = objectifs.find((o) => o.annee === annee && o.mois === mois)?.ca_cible ?? 0;
      const reste = Math.max(0, objMois - (paye + attente + signe));
      return { label: MOIS_LABELS_SHORT[moisDe(i)], paye, attente, signe, reste, objectif: objMois };
    });
  }, [plage, transactions, objectifs, clientIds]);

  // ───── CA cumulé (graphique) : montants mensuels de la période et de la période précédente ─────
  const minAnnee = years[years.length - 1] ?? now.getFullYear();
  const prevDispo = anneeDe(plagePrec.s) >= minAnnee;
  const nEcoules = Math.max(0, Math.min(plage.e - plage.s + 1, indexMois(now.getFullYear(), now.getMonth()) - plage.s + 1));
  const cumulMois = useMemo<MoisCumul[]>(() => {
    const montant = (i: number, statut: string) => {
      const cle = `${anneeDe(i)}-${pad2(moisDe(i) + 1)}`;
      return transactions
        .filter((t) => clientIds.has(t.projet_id) && t.statut === statut && dpDe(t).slice(0, 7) === cle)
        .reduce((acc, t) => acc + t.montant, 0);
    };
    const objectifMois = (i: number) => {
      const mensuel = objectifs.find((o) => o.annee === anneeDe(i) && o.mois === moisDe(i) + 1);
      if (mensuel) return mensuel.ca_cible;
      const annuel = objectifs.find((o) => o.annee === anneeDe(i) && o.mois === 0);
      return annuel ? annuel.ca_cible / 12 : 0;
    };
    return plageMois(plage).map((i, k) => ({
      xKey: `${anneeDe(i)}-${pad2(moisDe(i) + 1)}`,
      libelle: MOIS_LABELS_SHORT[moisDe(i)],
      titre: `${MOIS_LABELS[moisDe(i)]} ${anneeDe(i)}`,
      paye: montant(i, "paye"),
      facture: montant(i, "en_attente"),
      signe: montant(i, "signe"),
      previsionnel: montant(i, "previsionnel"),
      objectif: objectifMois(i),
      payePrec: prevDispo ? montant(plagePrec.s + k, "paye") : null,
    }));
  }, [plage, plagePrec, prevDispo, transactions, clientIds, objectifs]);

  // ───── Répartition du CA (projets ou statuts) et heures par projet ─────
  const totalRepartition = repartitionDonnees.reduce((s, d) => s + d.value, 0);
  const topPart = repartitionDonnees.length > 0 && totalRepartition > 0 ? (repartitionDonnees[0].value / totalRepartition) * 100 : 0;
  const heuresParProjetTous = useMemo(() => {
    const map = new Map<string, { id: string; nom: string; heures: number; type: string }>();
    for (const s of sessionsInPeriod) {
      const cur = map.get(s.projet_id) ?? { id: s.projet_id, nom: s.projets?.nom ?? "Inconnu", heures: 0, type: s.projets?.type ?? "client" };
      cur.heures += s.duree;
      map.set(s.projet_id, cur);
    }
    return [...map.values()].sort((a, b) => b.heures - a.heures);
  }, [sessionsInPeriod]);
  const heuresTotalesProjets = heuresParProjetTous.reduce((s, p) => s + p.heures, 0);

  if (loading) {
    return (
      <>
        <PageHeader title="Statistiques" />
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </>
    );
  }

  const libellePeriode = label;
  const unite = (n: number | null, suffixe: string) => (n === null ? "—" : `${Math.round(n * 10) / 10}${suffixe}`);
  const flecheVariation = (v: number | null, suffixe: string) => {
    if (v === null) return <span className="text-muted-foreground">Pas de période précédente</span>;
    const haut = v >= 0;
    return (
      <span className={cn("inline-flex items-center gap-1 text-sm", haut ? "text-success" : "text-warning")}>
        {haut ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
        {haut ? "+" : ""}{Math.round(v * 10) / 10}{suffixe} vs période préc.
      </span>
    );
  };

  const filtersNode = (
    <PeriodePicker
      label={label}
      presets={presets.map((p) => ({ key: p.key, label: p.label }))}
      activeKey={presets.find((p) => plageEgale(p.plage, plage))?.key ?? null}
      onPreset={(key) => {
        const choisi = presets.find((p) => p.key === key);
        if (choisi) setPlage(choisi.plage);
      }}
      customTitle="Plage personnalisée (par mois)"
      custom={(fermer) => (
        <PeriodeMoisForm
          plage={plage}
          minAnnee={years[years.length - 1] ?? now.getFullYear()}
          maxAnnee={now.getFullYear() + 1}
          onApply={(p) => {
            setPlage(p);
            fermer();
          }}
        />
      )}
    />
  );

  return (
    <>
      <PageHeader
        title="Statistiques"
        filters={filtersNode}
        filtersSummary={libellePeriode}
        actions={[{ label: "Exporter", icon: Download, onSelect: () => setExportOpen(true) }]}
      />

      <div className="flex flex-col gap-6">
        <KpiGrid>
          <KpiCard
            label="Jours facturés"
            value={<span>{Math.round(actuelle.jours * 10) / 10} <small className="font-sans text-base text-muted-foreground">j</small></span>}
            footer={<div className="flex flex-col gap-2"><span>{Math.round(actuelle.jours * 8 * 10) / 10}h équivalentes · {actuelle.nbPaiements} paiement{actuelle.nbPaiements > 1 ? "s" : ""}</span>{actuelle.sansDevis > 0 && <span className="text-destructive">⚠ {actuelle.sansDevis} paiement{actuelle.sansDevis > 1 ? "s" : ""} sans devis, non compté{actuelle.sansDevis > 1 ? "s" : ""}</span>}{flecheVariation(variation(actuelle.jours, precedente.jours), " j")}</div>}
            action={<Button variant="ghost" size="icon" aria-label="Voir les jours facturés" onClick={() => setKpiDetail("jours")}><Eye /></Button>}
          />
          <KpiCard
            label="TJM moyen"
            value={<span>{actuelle.tjm !== null ? <Amount value={actuelle.tjm} /> : "—"} <small className="font-sans text-base text-muted-foreground">/ j</small></span>}
            footer={<div className="flex flex-col gap-2"><span>Pondéré par le nombre de jours</span>{flecheVariation(variation(actuelle.tjm, precedente.tjm), "€")}</div>}
            action={<Button variant="ghost" size="icon" aria-label="Voir le TJM moyen" onClick={() => setKpiDetail("tjm")}><Eye /></Button>}
          />
          <KpiCard
            label="Panier moyen"
            value={<span>{actuelle.panier !== null ? <Amount value={actuelle.panier} /> : "—"} <small className="font-sans text-base text-muted-foreground">/ devis</small></span>}
            footer={<div className="flex flex-col gap-2"><span>{actuelle.parPrj !== null ? <Amount value={actuelle.parPrj} /> : "—"} en moyenne par projet</span>{flecheVariation(variation(actuelle.panier, precedente.panier), "€")}</div>}
            action={<Button variant="ghost" size="icon" aria-label="Voir le panier moyen par projet" onClick={() => setKpiDetail("panier")}><Eye /></Button>}
          />
          <KpiCard
            label="Objectif atteint"
            value={<span>{actuelle.atteint !== null ? Math.round(actuelle.atteint) : "—"} <small className="font-sans text-base text-muted-foreground">%</small></span>}
            footer={<div className="flex flex-col gap-2"><span><Amount value={actuelle.paye} /> payés sur <Amount value={actuelle.obj} /> d&apos;objectif</span>{flecheVariation(variation(actuelle.atteint, precedente.atteint), " pts")}</div>}
            action={<Button variant="ghost" size="icon" aria-label="Voir l'atteinte de l'objectif" onClick={() => setKpiDetail("objectif")}><Eye /></Button>}
          />
          <KpiCard
            label="Équivalent temps plein"
            value={<span>{actuelle.etp !== null ? Math.round(actuelle.etp) : "—"} <small className="font-sans text-base text-muted-foreground">%</small></span>}
            footer={<div className="flex flex-col gap-2"><span>{fh2(actuelle.heures)} travaillées sur {fh2(actuelle.capaciteCdi)} de base CDI (35 h/sem., hors 25 CP)</span>{flecheVariation(variation(actuelle.etp, precedente.etp), " pts")}</div>}
          />
        </KpiGrid>

        <div className="grid gap-4 desk:grid-cols-12">
          <Card className="desk:col-span-8">
            <CardHeader>
              <CardTitle className="font-heading text-xl font-medium">CA mensuel</CardTitle>
              <CardDescription>Objectif vs CA par statut · {libellePeriode}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-1" aria-hidden />CA payé</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-2" aria-hidden />Facturé en attente</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--state-signed)]" aria-hidden />Signé</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-primary" aria-hidden />Reste à faire pour atteindre l&apos;objectif du mois</li>
              </ul>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mensuel}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => formatEuro(Number(v))} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} width={72} />
                    <Tooltip cursor={{ fill: "var(--secondary)" }} formatter={(v, nom) => [formatEuro(Number(v)), String(nom)]} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Bar dataKey="paye" name="CA payé" stackId="ca" fill="var(--chart-1)" />
                    <Bar dataKey="attente" name="Facturé en attente" stackId="ca" fill="var(--chart-2)" />
                    <Bar dataKey="signe" name="Signé" stackId="ca" fill="var(--state-signed)" />
                    <Bar dataKey="reste" name="Reste à faire" stackId="ca" fill="color-mix(in oklab, var(--primary) 12%, transparent)" stroke="color-mix(in oklab, var(--primary) 55%, transparent)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="desk:col-span-4">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="font-heading text-xl font-medium">Répartition du CA</CardTitle>
                <CardDescription>{libellePeriode} · {repartition === "projets" ? "par projet" : "par statut"}</CardDescription>
              </div>
              <Segmented label="Répartir le CA par" value={repartition} onChange={setRepartition} options={[{ value: "projets", label: "Projets" }, { value: "statuts", label: "Statuts" }]} />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {repartitionDonnees.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun CA sur la période.</p>
              ) : (
                <>
                  <div className="relative h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={repartitionDonnees} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" stroke="none">
                          {repartitionCouleurs.map((c, i) => <Cell key={i} fill={c} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatEuro(Number(v))} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono text-2xl tabular-nums"><Amount value={totalRepartition} /></span>
                      <span className="text-xs text-muted-foreground">de CA</span>
                    </div>
                  </div>
                  <ul className="flex flex-col divide-y divide-border text-sm">
                    {repartitionDonnees.slice(0, 6).map((d, i) => (
                      <li key={d.name} className="flex items-center justify-between gap-2 py-2">
                        <span className="flex min-w-0 items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ background: repartitionCouleurs[i] }} aria-hidden /><span className="truncate">{d.name}</span></span>
                        <span className="flex shrink-0 items-center gap-3 tabular-nums"><span className="font-mono"><Amount value={d.value} /></span><span className="text-muted-foreground">{Math.round((d.value / totalRepartition) * 100)} %</span></span>
                      </li>
                    ))}
                  </ul>
                  {repartition === "projets" && topPart > 50 && (
                    <p className="border-t border-border pt-3 text-sm text-muted-foreground"><span className="text-foreground">{repartitionDonnees[0].name}</span> pèse {Math.round(topPart)} % du CA : un client concentre plus de la moitié de l&apos;activité.</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <CaCumuleChart mois={cumulMois} nEcoules={nEcoules} prevDispo={prevDispo} prevLabel={plageLabel(plagePrec)} label={label} />

          <Card className="desk:col-span-4">
            <CardHeader>
              <CardTitle className="font-heading text-xl font-medium">Heures par projet</CardTitle>
              <CardDescription>{libellePeriode}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {heuresParProjetTous.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune heure sur la période.</p>
              ) : (
                <>
                  <div className="relative h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={heuresParProjetTous} dataKey="heures" nameKey="nom" innerRadius="62%" outerRadius="92%" stroke="none">
                          {heuresParProjetTous.map((p) => <Cell key={p.id} fill={couleurDuProjetId(p.id)} />)}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono text-2xl tabular-nums">{formatHeures(heuresTotalesProjets)}</span>
                      <span className="text-xs text-muted-foreground">travaillées</span>
                    </div>
                  </div>
                  <ul className="flex flex-col divide-y divide-border text-sm">
                    {heuresParProjetTous.slice(0, 6).map((p, i) => {
                      const valeur = tjmParProjet.get(p.id) ? p.heures * (((tjmParProjet.get(p.id) ?? 0)) / 8) : null;
                      return (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                          <span className="flex min-w-0 items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ background: couleurDuProjetId(p.id) }} aria-hidden /><span className="truncate">{p.nom}</span></span>
                          <span className="flex shrink-0 items-center gap-3 text-right tabular-nums">
                            <span className="flex flex-col items-end">
                              <span>{formatHeures(p.heures)} <span className="text-muted-foreground">{Math.round((p.heures / heuresTotalesProjets) * 100)} %</span></span>
                              <span className="font-mono text-xs text-muted-foreground">{p.type === "client" && valeur !== null ? <>{formatEuro(valeur)} au TJM</> : p.type === "client" ? "—" : "non facturable"}</span>
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="border-t border-border pt-3 text-sm">
                    Valeur du temps facturable : <span className="font-medium"><Amount value={valeurTempsTotale} /></span>
                    <span className="block text-xs text-muted-foreground">(heures sur projets clients × TJM ÷ 8)</span>
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

      </div>

      <DetailDialog open={kpiDetail !== null} onOpenChange={(o) => { if (!o) setKpiDetail(null); }} title={kpiDetail === "jours" ? "Jours facturés" : kpiDetail === "tjm" ? "TJM moyen" : kpiDetail === "panier" ? "Panier moyen" : "Objectif atteint"} description={`${libellePeriode} · comparé à la période précédente (${plageLabel(plagePrec)})`}>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Période</dt><dd className="tabular-nums">{kpiDetail === "jours" ? `${Math.round(actuelle.jours * 10) / 10} j` : kpiDetail === "tjm" ? unite(actuelle.tjm, "€") : kpiDetail === "panier" ? unite(actuelle.panier, "€") : unite(actuelle.atteint, " %")}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Période précédente</dt><dd className="tabular-nums">{kpiDetail === "jours" ? `${Math.round(precedente.jours * 10) / 10} j` : kpiDetail === "tjm" ? unite(precedente.tjm, "€") : kpiDetail === "panier" ? unite(precedente.panier, "€") : unite(precedente.atteint, " %")}</dd></div>
        </dl>
      </DetailDialog>
    </>
  );
}

function KPI({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--brand-surface-hover)] p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div
        className={`mt-1 text-xl font-bold ${
          accent ? "text-[var(--brand-accent)]" : "text-foreground"
        }`}
      >
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function MiniBarChart({ data }: { data: { label: string; value: number }[] }) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <div className="mb-2 text-xs font-medium text-muted-foreground">
        CA payé par période
      </div>
      <div className="flex h-32 items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--brand-surface-hover)] p-3">
        {data.map((d, i) => {
          const h = (d.value / max) * 100;
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full text-center text-[10px] text-muted-foreground">
                {d.value > 0 ? <Amount value={d.value} compact /> : ""}
              </div>
              <div
                className="w-full rounded-t bg-[var(--brand-accent)]"
                style={{ height: `${h}%`, minHeight: d.value > 0 ? 2 : 0 }}
              />
              <div className="text-[10px] text-muted-foreground">{d.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DonutLegend({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return null;

  const colors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
    "var(--muted-foreground)",
  ];

  // Conic gradient (cumul calculé sans réassignation)
  const stops = data
    .map((d, i) => {
      const before = data.slice(0, i).reduce((s, x) => s + x.value, 0);
      const from = (before / total) * 100;
      const to = ((before + d.value) / total) * 100;
      return `${colors[i % colors.length]} ${from}% ${to}%`;
    })
    .join(", ");

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div
        className="relative size-32 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${stops})` }}
      >
        <div className="absolute inset-[22%] rounded-full bg-[var(--background)]" />
      </div>
      <div className="flex-1 space-y-1.5">
        {data.map((d, i) => {
          const pct = ((d.value / total) * 100).toFixed(0);
          return (
            <div key={i} className="flex items-center gap-2 text-xs">
              <div
                className="size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: colors[i % colors.length] }}
              />
              <span className="flex-1 truncate text-foreground">{d.label}</span>
              <span className="text-muted-foreground">
                {d.value.toFixed(1)} h ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
