"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { useState } from "react";

export function BusinessComponentsSection() {
  const [isPrivate, setIsPrivate] = useState(false);

  return (
    <div className="space-y-12">
      {/* Amount Component */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Amount (Private Mode)</h3>
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted-foreground)]">
            The Amount component displays monetary values with privacy toggle support.
          </p>
          <div className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-sm text-[var(--muted-foreground)] mb-1">Display mode:</p>
                <p className="text-2xl font-semibold font-mono">
                  {isPrivate ? "••••" : "€1,250.50"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPrivate(!isPrivate)}
                className="h-8 w-8"
              >
                {isPrivate ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-[var(--muted-foreground)] mt-3">
              Status: {isPrivate ? "Privacy ON" : "Privacy OFF"}
            </p>
          </div>
        </div>
      </div>

      {/* Task Labels / Étiquettes */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Task Labels (Étiquettes)</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-4">
          From <code className="bg-[white/5] px-1">src/lib/etiquettes.ts</code>
        </p>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-[var(--muted-foreground)] mb-2">Available labels:</p>
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-teal-500/20 text-teal-400 border-teal-500/30">
                Teal Label
              </Badge>
              <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                Yellow Label
              </Badge>
              <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/30">
                Indigo Label
              </Badge>
              <Badge className="bg-sky-500/20 text-sky-400 border-sky-500/30">
                Sky Label
              </Badge>
              <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                Purple Label
              </Badge>
              <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">
                Orange Label
              </Badge>
              <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30">
                Cyan Label
              </Badge>
            </div>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Pattern: <code className="bg-[white/5] px-1">bg-{'{color}'}-500/20 text-{'{color}'}-400 border-{'{color}'}-500/30</code>
          </p>
        </div>
      </div>

      {/* Pill Toggle / PillToggle */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Pill Toggle</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-4">
          Generic toggle component used in projets listing for filter/status selection
        </p>
        <div className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
          <div className="flex gap-2">
            <button className="px-3 py-1.5 rounded-full text-sm font-medium bg-brand-accent text-[var(--background)] transition">
              All Projects
            </button>
            <button className="px-3 py-1.5 rounded-full text-sm font-medium text-[var(--muted-foreground)] hover:text-foreground hover:bg-[var(--input)] transition">
              Active
            </button>
            <button className="px-3 py-1.5 rounded-full text-sm font-medium text-[var(--muted-foreground)] hover:text-foreground hover:bg-[var(--input)] transition">
              Archived
            </button>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-3">
            Built with: Tailwind classes for background, text color, and hover states
          </p>
        </div>
      </div>

      {/* KPI Component */}
      <div>
        <h3 className="text-lg font-semibold mb-6">KPI (Key Performance Indicator)</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-4">
          Used in rapport & dashboard pages to display metric cards
        </p>
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-xs text-[var(--muted-foreground)] mb-2">Revenue (CA)</p>
              <p className="text-2xl font-bold font-mono">€12,450</p>
              <p className="text-xs text-[var(--brand-accent-hover)] mt-2">↑ 12% vs last month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-xs text-[var(--muted-foreground)] mb-2">Hours Billed</p>
              <p className="text-2xl font-bold font-mono">142h</p>
              <p className="text-xs text-[var(--destructive)] mt-2">↓ 8% vs target</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-xs text-[var(--muted-foreground)] mb-2">Margin</p>
              <p className="text-2xl font-bold font-mono">68%</p>
              <p className="text-xs text-[var(--brand-accent)] mt-2">↑ 4% vs expected</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Status/State Labels */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Status Indicators</h3>
        <div className="space-y-4">
          <div className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
            <p className="text-sm text-[var(--muted-foreground)] mb-3">Semantic colors used for state:</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-emerald-400"></div>
                <span className="text-sm">Success: emerald-400 / var(--brand-accent)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-amber-400"></div>
                <span className="text-sm">Warning: amber-400</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-400"></div>
                <span className="text-sm">Error: red-400 / var(--destructive)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-blue-400"></div>
                <span className="text-sm">Info: blue-400</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tooltips & Recharts Components */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Charts & Custom Tooltips</h3>
        <div className="p-4 bg-[emerald-500/10] border border-[var(--brand-accent)] rounded-lg">
          <p className="text-sm mb-2">
            <strong>DEBT:</strong> Five identical <code className="bg-[white/5] px-1">CustomTooltip</code> components 
            are duplicated across dashboard pages (CaMensuelChart, EvolutionHeuresChart, etc.)
          </p>
          <p className="text-sm text-[var(--muted-foreground)]">
            Should be extracted to <code className="bg-[white/5] px-1">src/components/charts/custom-tooltip.tsx</code> for reuse.
          </p>
        </div>
      </div>
    </div>
  );
}
