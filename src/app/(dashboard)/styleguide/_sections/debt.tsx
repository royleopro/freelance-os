"use client";

import { AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function DebtSection() {
  const issues = [
    {
      title: "Hardcoded colors in component classes",
      severity: "high",
      occurrences: 200,
      examples: ['var(--muted-foreground)', 'var(--brand-accent)', 'rgba(255,255,255,.06)', 'var(--card)', 'var(--brand-surface-hover)'],
      impact: "Tokens are defined but widely ignored; updates require many file changes",
      fix: "Replace all hex/rgba with CSS variables or Tailwind classes",
    },
    {
      title: "Secondary button variant inconsistency",
      severity: "medium",
      occurrences: 1,
      examples: ['--secondary: transparent', 'Button secondary: var(--card)'],
      impact: "Token defines transparent, but Button component uses hardcoded var(--card)",
      fix: "Align Button.tsx secondary variant with token value or update token",
    },
    {
      title: "Chart colors invisible on dark backgrounds",
      severity: "medium",
      occurrences: 2,
      examples: ['--chart-2: var(--card)', '--chart-5: var(--brand-surface-hover)'],
      impact: "Low contrast on dark background makes these series invisible in charts",
      fix: "Use lighter colors (e.g., #3A3A3A, #4A4A4A) or add semantic meaning",
    },
    {
      title: "Inconsistent green accent values",
      severity: "low",
      occurrences: 6,
      examples: ['var(--brand-accent) (token)', 'emerald-500', 'emerald-600', 'var(--brand-accent-hover) (hover)'],
      impact: "Multiple shades of green used interchangeably; brand recognition unclear",
      fix: "Standardize on single green palette with defined hover/active states",
    },
    {
      title: "Missing state tokens (warning, info, success)",
      severity: "high",
      occurrences: 0,
      examples: ['emerald-400', 'amber-400', 'blue-400', 'amber-500 (undocumented orange)'],
      impact: "Status colors defined ad-hoc across components; no single source of truth",
      fix: "Add semantic tokens: --success, --warning, --info, --destructive (already partial)",
    },
    {
      title: "Duplicated CustomTooltip components",
      severity: "medium",
      occurrences: 5,
      examples: ['CaMensuelChart', 'EvolutionHeuresChart', 'RepartitionCAChart', 'RepartitionHeuresChart', 'SemaineChart'],
      impact: "Maintenance burden; five identical implementations across dashboard",
      fix: "Extract to src/components/charts/custom-tooltip.tsx",
    },
    {
      title: "Multiple alpha values for same purpose",
      severity: "low",
      occurrences: 20,
      examples: ['rgba(255,255,255,.04)', '.06', '.08', '.12', 'rgba(10,207,131,.1)', '.15', '.2'],
      impact: "Opacity scale inconsistent; no documented alpha levels",
      fix: "Define alpha scale in tokens (e.g., --alpha-subtle, --alpha-medium, --alpha-strong)",
    },
    {
      title: "Satoshi font loaded via external link, not next/font",
      severity: "low",
      occurrences: 1,
      examples: ['<link> in layout.tsx from Fontshare'],
      impact: "No performance optimization (no subset, no swap), no FOUT mitigation",
      fix: "Migrate to @next/font/local or evaluate web font strategies",
    },
    {
      title: "Dark-only theme (no light mode variant)",
      severity: "low",
      occurrences: 0,
      examples: ['.dark { ... } = :root { ... }'],
      impact: "App locked to dark mode; no light theme option",
      fix: "Define light mode tokens and toggle via theme provider (optional feature)",
    },
  ];

  const severityColor = {
    high: "bg-red-500/20 text-red-400 border-red-500/30",
    medium: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  };

  return (
    <div className="space-y-8">
      <div className="p-4 bg-[rgba(239,68,68,0.1)] border border-[var(--destructive)] rounded-lg">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-[var(--destructive)] flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium mb-1">Design System Debt Summary</h4>
            <p className="text-sm text-[var(--muted-foreground)]">
              Freelance OS has significant technical debt in its design system implementation. 
              This page documents known issues to prioritize during refactoring and Figma migration.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {issues.map((issue, idx) => (
          <div key={idx} className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
            <div className="flex items-start justify-between gap-4 mb-3">
              <h4 className="font-medium">{issue.title}</h4>
              <Badge className={severityColor[issue.severity as "high" | "medium" | "low"]}>
                {issue.severity.toUpperCase()}
              </Badge>
            </div>

            <div className="grid md:grid-cols-2 gap-4 text-sm mb-3">
              <div>
                <p className="text-xs text-[var(--muted-foreground)] mb-1">Occurrences:</p>
                <p className="font-mono font-semibold text-base">{issue.occurrences}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--muted-foreground)] mb-1">Examples:</p>
                <div className="flex flex-wrap gap-1">
                  {issue.examples.slice(0, 2).map((ex, i) => (
                    <code key={i} className="bg-[white/5] px-1.5 py-0.5 rounded text-xs">
                      {ex}
                    </code>
                  ))}
                  {issue.examples.length > 2 && (
                    <span className="text-xs text-[var(--muted-foreground)]">+ {issue.examples.length - 2} more</span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div>
                <p className="text-xs text-[var(--muted-foreground)] font-medium mb-1">Impact:</p>
                <p className="text-[var(--muted-foreground)]">{issue.impact}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--muted-foreground)] font-medium mb-1">Recommended Fix:</p>
                <p className="text-[var(--brand-accent)]">{issue.fix}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-[emerald-500/10] border border-[var(--brand-accent)] rounded-lg">
        <h4 className="font-medium mb-2">Refactoring Roadmap</h4>
        <ol className="space-y-2 text-sm text-[var(--muted-foreground)] list-decimal list-inside">
          <li>Extract CustomTooltip components (quick win, low risk)</li>
          <li>Define semantic state tokens (success, warning, info)</li>
          <li>Replace 200+ hardcoded colors with CSS variables</li>
          <li>Fix chart color contrast issues</li>
          <li>Standardize green palette and alpha scale</li>
          <li>Migrate Satoshi font to @next/font</li>
          <li>Create Figma design system from validated tokens</li>
          <li>Implement Code Connect mapping (design ↔ code)</li>
        </ol>
      </div>
    </div>
  );
}
