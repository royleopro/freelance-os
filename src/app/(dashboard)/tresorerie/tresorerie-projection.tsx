"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Amount } from "@/components/amount";
import { formatEuro } from "@/lib/format";
import { usePrivacyMode } from "@/lib/privacy-context";
import type { LigneProjection, MoisProjection } from "./tresorerie-model";

const W = 900;
const H = 330;
const L = 52;
const R = 14;
const T = 14;
const B = 30;

export interface ProjetCouleur {
  id: string;
  nom: string;
  couleur: string;
}

interface Props {
  mois: MoisProjection[];
  lignes: LigneProjection[];
  inclurePrev: boolean;
  depart: number;
  projets: ProjetCouleur[];
}

/** Graphique « Solde de trésorerie projeté sur 12 mois » avec détail au survol et au clavier. */
export function TresorerieProjection({ mois, lignes, inclurePrev, depart, projets }: Props) {
  const { isHidden } = usePrivacyMode();
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const [sel, setSel] = useState(-1);

  const geo = useMemo(() => {
    const valeurs = lignes.map((l) => l.fin).concat([0, depart]);
    const pas = 2000;
    const yMin = Math.floor(Math.min(...valeurs) / pas) * pas;
    let yMax = Math.ceil(Math.max(...valeurs) / pas) * pas;
    if (yMax === yMin) yMax = yMin + pas;
    const ys = (v: number) => T + (H - T - B) * (1 - (v - yMin) / (yMax - yMin));
    const bw = (W - L - R) / HORIZON_COUNT;
    const xs = lignes.map((_, i) => L + bw * i + bw / 2);
    const pts = lignes.map((l, i) => [xs[i], ys(l.fin)] as const);
    const chemin = "M" + pts.map((p) => p.join(",")).join(" L");
    const graduations: number[] = [];
    for (let v = yMin; v <= yMax; v += pas) graduations.push(v);
    const neg = lignes.findIndex((l) => l.fin < 0);
    return { yMin, yMax, ys, bw, xs, pts, chemin, graduations, neg };
  }, [lignes, depart]);

  const bas = lignes.reduce((a, b) => (b.fin < a.fin ? b : a), lignes[0]);
  const dernier = lignes[lignes.length - 1];
  const premierMois = mois[0];
  const dernierMois = mois[mois.length - 1];
  const nomMois = (m: MoisProjection) => `${m.long.charAt(0).toUpperCase()}${m.long.slice(1)}`;

  function indexDepuisPointeur(clientX: number): number {
    const svg = svgRef.current;
    if (!svg) return 0;
    const r = svg.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * W;
    return Math.max(0, Math.min(HORIZON_COUNT - 1, Math.floor((x - L) / geo.bw)));
  }

  const actif = sel >= 0 ? lignes[sel] : null;
  const actifMois = sel >= 0 ? mois[sel] : null;
  const gaucheTip = actif ? (sel < 7 ? `calc(${(geo.xs[sel] / W) * 100}% + 16px)` : `calc(${(geo.xs[sel] / W) * 100}% - 266px)`) : "0";

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          tabIndex={0}
          aria-label="Solde de trésorerie projeté sur 12 mois, détail par mois au survol ou avec les flèches"
          className="block h-auto w-full touch-none outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); setSel((s) => Math.min(HORIZON_COUNT - 1, s + 1)); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); setSel((s) => Math.max(0, s < 0 ? 0 : s - 1)); }
            else if (e.key === "Escape") setSel(-1);
          }}
          onBlur={() => setSel(-1)}
        >
          <defs>
            <clipPath id={`cUp-${uid}`}><rect x={0} y={0} width={W} height={geo.ys(0)} /></clipPath>
            <clipPath id={`cDn-${uid}`}><rect x={0} y={geo.ys(0)} width={W} height={H} /></clipPath>
            <linearGradient id={`gA-${uid}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.22} />
              <stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>

          {geo.graduations.map((v) => {
            const y = geo.ys(v);
            return (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y} y2={y} stroke={v === 0 ? "var(--muted-foreground)" : "var(--border)"} strokeDasharray={v === 0 ? undefined : "3 4"} strokeWidth={v === 0 ? 1.5 : 1} />
                <text x={L - 10} y={y + 4} textAnchor="end" fontSize={12} fill={v === 0 ? "var(--foreground)" : "var(--muted-foreground)"} style={{ filter: isHidden ? "blur(6px)" : undefined }}>
                  {`${(v / 1000).toLocaleString("fr-FR")} k€`}
                </text>
              </g>
            );
          })}

          {mois.map((m, i) => (
            <text key={m.cle} x={geo.xs[i]} y={H - 8} textAnchor="middle" fontSize={12} fill={i === 0 ? "var(--foreground)" : "var(--muted-foreground)"} fontWeight={i === 0 ? 600 : 400}>
              {m.court}{m.mois === 0 ? ` ${String(m.annee).slice(2)}` : ""}
            </text>
          ))}

          <path d={`${geo.chemin} L${geo.xs[HORIZON_COUNT - 1]},${geo.ys(0)} L${geo.xs[0]},${geo.ys(0)}Z`} fill={`url(#gA-${uid})`} clipPath={`url(#cUp-${uid})`} />
          <path d={geo.chemin} fill="none" stroke="var(--chart-1)" strokeWidth={2.5} strokeLinejoin="round" clipPath={`url(#cUp-${uid})`} />
          <path d={geo.chemin} fill="none" stroke="var(--warning)" strokeWidth={2.5} strokeLinejoin="round" clipPath={`url(#cDn-${uid})`} />

          {lignes.map((l, i) => (
            <circle key={l.i} cx={geo.pts[i][0]} cy={geo.pts[i][1]} r={4} fill="var(--background)" stroke={l.fin < 0 ? "var(--warning)" : "var(--chart-1)"} strokeWidth={2} />
          ))}

          {geo.neg > 0 && (() => {
            const a = lignes[geo.neg - 1];
            const b = lignes[geo.neg];
            const t = a.fin / (a.fin - b.fin);
            const x = geo.xs[geo.neg - 1] + (geo.xs[geo.neg] - geo.xs[geo.neg - 1]) * t;
            const y = geo.ys(0);
            return (
              <g>
                <circle cx={x} cy={y} r={5} fill="var(--warning)" />
                <text x={x + 10} y={y - 10} fontSize={12} fontWeight={500} fill="var(--warning)">Passe sous 0 € en {mois[geo.neg].court}</text>
              </g>
            );
          })()}
          {geo.neg === 0 && (
            <text x={geo.xs[0] + 10} y={geo.ys(0) - 10} fontSize={12} fontWeight={500} fill="var(--warning)">Sous 0 € dès ce mois</text>
          )}

          {actif && (
            <g>
              <line x1={geo.xs[sel]} x2={geo.xs[sel]} y1={T} y2={H - B} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
              <circle cx={geo.xs[sel]} cy={geo.ys(actif.fin)} r={6} fill={actif.fin < 0 ? "var(--warning)" : "var(--foreground)"} />
            </g>
          )}

          <rect
            x={L}
            y={0}
            width={W - L - R}
            height={H}
            fill="transparent"
            onPointerMove={(e) => setSel(indexDepuisPointeur(e.clientX))}
            onPointerLeave={() => setSel(-1)}
          />
        </svg>

        {actif && actifMois && (
          <div
            role="tooltip"
            className="pointer-events-none absolute top-2 z-10 w-[250px] rounded-xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg"
            style={{ left: gaucheTip }}
          >
            <p className="mb-2 font-medium">{nomMois(actifMois)}</p>
            <dl className="flex flex-col gap-1">
              <Ligne nom="Solde début"><Amount value={actif.debut} /></Ligne>
              <Ligne nom="CA signé"><Amount value={actif.sig} /></Ligne>
              {inclurePrev && <Ligne nom="CA prévisionnel"><Amount value={actif.pr} /></Ligne>}
              <Ligne nom="Frais mensuels"><Amount value={moins(actif.fra)} /></Ligne>
              <Ligne nom="URSSAF"><Amount value={moins(actif.urs)} /></Ligne>
              <Ligne nom="Salaire simulé"><Amount value={moins(actif.sal)} /></Ligne>
              <Ligne nom="Solde fin" fort>
                <span className={actif.fin < 0 ? "text-warning" : undefined}><Amount value={actif.fin} /></span>
              </Ligne>
            </dl>
            {actifMois.projets.length > 0 && (
              <div className="mt-3 border-t border-border pt-2">
                <p className="mb-1 text-xs text-muted-foreground">CA par projet</p>
                <ul className="flex flex-col gap-1">
                  {actifMois.projets
                    .map((p) => ({ ...p, total: p.sig + (inclurePrev ? p.pr : 0) }))
                    .filter((p) => p.total > 0)
                    .sort((a, b) => b.total - a.total)
                    .map((p) => {
                      const projet = projets.find((x) => x.id === p.projetId);
                      return (
                        <li key={p.projetId || "hors"} className="flex items-center justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <i className="size-2 shrink-0 rounded-full" style={{ background: projet?.couleur ?? "var(--muted-foreground)" }} aria-hidden />
                            <span className="truncate">{projet?.nom ?? "Projet"}</span>
                          </span>
                          <span className="shrink-0 tabular-nums">
                            <Amount value={p.total} />
                            {inclurePrev && p.pr > 0 && <span className="ml-1 text-xs text-muted-foreground">dont {formatEuro(p.pr)} prév.</span>}
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Chip>Solde de départ <b className="tabular-nums font-medium"><Amount value={depart} /></b></Chip>
        <Chip neg={bas.fin < 0}>Point bas <b className="tabular-nums font-medium"><Amount value={bas.fin} /></b> en {mois[lignes.indexOf(bas)]?.long}</Chip>
        <Chip>Solde dans 12 mois <b className="tabular-nums font-medium"><Amount value={dernier.fin} /></b></Chip>
      </div>
      <p className="sr-only">{`${premierMois?.long} à ${dernierMois?.long}`}</p>
    </div>
  );
}

const HORIZON_COUNT = 12;

/** Opposé d'un montant, sans -0. */
const moins = (n: number) => (n === 0 ? 0 : -n);

function Ligne({ nom, children, fort }: { nom: string; children: React.ReactNode; fort?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${fort ? "mt-1 border-t border-border pt-1 font-medium" : "text-muted-foreground"}`}>
      <dt>{nom}</dt>
      <dd className="tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

function Chip({ children, neg }: { children: React.ReactNode; neg?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-muted-foreground ${neg ? "text-warning" : ""} bg-secondary`}>
      {children}
    </span>
  );
}
