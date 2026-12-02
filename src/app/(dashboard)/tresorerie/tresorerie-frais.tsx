"use client";

import { useState } from "react";
import { Amount } from "@/components/amount";
import { formatEuro } from "@/lib/format";
import type { CategorieFrais } from "./tresorerie-model";

const S = 220;
const RO = 104;
const RI = 74;
const C = S / 2;

/** Couleur de catégorie : tokens du graphique, dans l'ordre des catégories. */
export function couleurCategorie(index: number): string {
  return `var(--chart-${(index % 5) + 1})`;
}

interface Props {
  categories: CategorieFrais[];
  mensuel: number;
}

/** Donut des frais fixes par catégorie avec détail par abonnement au survol / focus. */
export function TresorerieFrais({ categories, mensuel }: Props) {
  const [actif, setActif] = useState<{ nom: string; x: number; y: number } | null>(null);
  const tot = mensuel || 1;

  // Segments du donut
  let a0 = -Math.PI / 2;
  const segments = categories.map((cat, idx) => {
    const da = (2 * Math.PI * cat.mensuel) / tot;
    const a1 = a0 + da - 0.03;
    const big = da > Math.PI ? 1 : 0;
    const p = [
      [C + RO * Math.cos(a0), C + RO * Math.sin(a0)],
      [C + RO * Math.cos(a1), C + RO * Math.sin(a1)],
      [C + RI * Math.cos(a1), C + RI * Math.sin(a1)],
      [C + RI * Math.cos(a0), C + RI * Math.sin(a0)],
    ];
    const d = `M${p[0]} A${RO} ${RO} 0 ${big} 1 ${p[1]} L${p[2]} A${RI} ${RI} 0 ${big} 0 ${p[3]}Z`;
    a0 += da;
    return { cat, idx, d };
  });

  const catActive = actif ? categories.find((c) => c.nom === actif.nom) : null;

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-center">
      <div className="relative mx-auto w-full max-w-[220px] shrink-0" onPointerLeave={() => setActif(null)}>
        <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Répartition des frais fixes par catégorie" className="block h-auto w-full">
          {segments.map(({ cat, idx, d }) => (
            <path
              key={cat.nom}
              d={d}
              fill={couleurCategorie(idx)}
              tabIndex={0}
              role="img"
              aria-label={`${cat.nom} : ${formatEuro(cat.mensuel)} par mois, ${Math.round((cat.mensuel / tot) * 100)} % des frais fixes`}
              opacity={actif && actif.nom !== cat.nom ? 0.35 : 1}
              className="cursor-default outline-none transition-opacity"
              onPointerEnter={(e) => placer(e, cat.nom)}
              onPointerMove={(e) => placer(e, cat.nom)}
              onFocus={(e) => {
                const r = (e.currentTarget as SVGPathElement).getBoundingClientRect();
                const parent = (e.currentTarget as SVGPathElement).ownerSVGElement?.parentElement?.getBoundingClientRect();
                if (parent) setActif({ nom: cat.nom, x: r.left - parent.left + r.width / 2, y: r.top - parent.top + r.height / 2 });
              }}
              onBlur={() => setActif(null)}
              onKeyDown={(e) => { if (e.key === "Escape") setActif(null); }}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <b className="font-heading text-2xl font-medium tabular-nums"><Amount value={mensuel} /></b>
          <small className="text-xs text-muted-foreground">par mois</small>
          <small className="text-xs text-muted-foreground"><Amount value={mensuel * 12} /> par an</small>
        </div>

        {catActive && actif && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 w-[250px] rounded-xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg"
            style={{ left: Math.max(0, Math.min(actif.x + 18, 220 - 250)), top: Math.max(0, actif.y - 60) }}
          >
            <p className="mb-1 flex items-center gap-2 font-medium">
              <i className="size-2.5 rounded-full" style={{ background: couleurCategorie(categories.indexOf(catActive)) }} aria-hidden />
              {catActive.nom}
            </p>
            <p className="mb-2 text-xs text-muted-foreground">
              {formatEuro(catActive.mensuel)} par mois · {Math.round((catActive.mensuel / tot) * 100)} % des frais fixes
            </p>
            <ul className="flex flex-col gap-1">
              {[...catActive.abos].sort((a, b) => b.cout - a.cout).map((a) => (
                <li key={a.nom} className="flex items-center justify-between gap-3">
                  <span className="truncate">
                    {a.nom}
                    {a.annuel && <span className="ml-1 text-xs text-muted-foreground">{formatEuro(a.montant)} / an</span>}
                  </span>
                  <span className="shrink-0 tabular-nums"><Amount value={a.cout} /></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <ul className="flex min-w-0 flex-1 flex-col divide-y divide-border">
        {categories.length === 0 && <li className="py-2 text-sm text-muted-foreground">Aucun abonnement actif.</li>}
        {categories.map((cat, idx) => (
          <li key={cat.nom} className="flex items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-2 font-medium">
                <i className="size-2.5 shrink-0 rounded-full" style={{ background: couleurCategorie(idx) }} aria-hidden />
                {cat.nom}
              </span>
              <span className="truncate text-xs text-muted-foreground">{cat.abos.map((a) => a.nom).join(", ")}</span>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <span className="tabular-nums"><Amount value={cat.mensuel} /></span>
              <span className="text-xs text-muted-foreground">{Math.round((cat.mensuel / tot) * 100)} %</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  function placer(e: React.PointerEvent<SVGPathElement>, nom: string) {
    const parent = (e.currentTarget as SVGPathElement).ownerSVGElement?.parentElement?.getBoundingClientRect();
    if (!parent) return;
    setActif({ nom, x: e.clientX - parent.left, y: e.clientY - parent.top });
  }
}
