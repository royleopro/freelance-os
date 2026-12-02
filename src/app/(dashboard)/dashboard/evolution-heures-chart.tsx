"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Area,
} from "recharts";

interface DataPoint {
  label: string;
  heures: number;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload?.[0]) return null;
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm shadow-md">
      <p className="font-medium text-foreground mb-0.5">{label}</p>
      <p className="text-[var(--brand-accent)]">{payload[0].value.toFixed(1)}h</p>
    </div>
  );
}

export function EvolutionHeuresChart({ data }: { data: DataPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-sm text-[var(--muted-foreground)]">
        Aucune donnee
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="heuresGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand-accent)" stopOpacity={0.15} />
            <stop offset="100%" stopColor="var(--brand-accent)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--border)"
          vertical={false}
        />
        <XAxis
          dataKey="label"
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}h`}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ stroke: "white/10" }} />
        <Area
          type="monotone"
          dataKey="heures"
          fill="url(#heuresGradient)"
          stroke="transparent"
        />
        <Line
          type="monotone"
          dataKey="heures"
          stroke="var(--brand-accent)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: "var(--brand-accent)", stroke: "var(--background)", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
