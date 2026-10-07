"use client";

import { useMemo } from "react";
import { usePrivacyMode } from "@/lib/privacy-context";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface ProjetCA {
  nom: string;
  montant: number;
}

const formatEuro = (n: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);

function generateColors(count: number): string[] {
  const base = [1, 0.7, 0.5, 0.35, 0.22, 0.14, 0.08];
  return Array.from({ length: count }, (_, i) => {
    const opacity = base[i % base.length];
    return `rgba(10,207,131,${opacity})`;
  });
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ProjetCA & { percent: number } }[];
}) {
  const { isHidden } = usePrivacyMode();
  if (!active || !payload?.[0]) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm shadow-md">
      <p className="font-medium text-white mb-0.5">{d.nom}</p>
      <p className={`text-[var(--brand-accent)]${isHidden ? " blur-sm select-none" : ""}`}>{formatEuro(d.montant)}</p>
      <p className="text-[var(--muted-foreground)]">{(d.percent * 100).toFixed(0)}%</p>
    </div>
  );
}

export function RepartitionCAChart({ data }: { data: ProjetCA[] }) {
  const { isHidden } = usePrivacyMode();
  const sorted = useMemo(
    () => [...data].sort((a, b) => b.montant - a.montant),
    [data]
  );

  const total = useMemo(
    () => sorted.reduce((s, d) => s + d.montant, 0),
    [sorted]
  );

  const withPercent = useMemo(
    () => sorted.map((d) => ({ ...d, percent: total > 0 ? d.montant / total : 0 })),
    [sorted, total]
  );

  const colors = useMemo(() => generateColors(sorted.length), [sorted.length]);

  if (sorted.length === 0) {
    return (
      <div className="flex items-center justify-center h-[250px] text-sm text-[var(--muted-foreground)]">
        Aucune donnee
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <ResponsiveContainer width="50%" height={250}>
        <PieChart>
          <Pie
            data={withPercent}
            dataKey="montant"
            nameKey="nom"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            strokeWidth={0}
            paddingAngle={2}
          >
            {withPercent.map((_, i) => (
              <Cell key={i} fill={colors[i]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex-1 space-y-1.5 min-w-0">
        {sorted.slice(0, 6).map((item, i) => (
          <div key={item.nom} className="flex items-center gap-2 text-xs">
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: colors[i] }}
            />
            <span className="text-white truncate flex-1">{item.nom}</span>
            <span className={`text-[var(--muted-foreground)] shrink-0${isHidden ? " blur-sm select-none" : ""}`}>{formatEuro(item.montant)}</span>
          </div>
        ))}
        {sorted.length > 6 && (
          <p className="text-xs text-[var(--muted-foreground)] pl-[18px]">
            +{sorted.length - 6} autres
          </p>
        )}
      </div>
    </div>
  );
}
