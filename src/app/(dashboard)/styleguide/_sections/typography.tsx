"use client";

import { typographyScale, fontFamilies } from "../_data/tokens";

export function TypographySection() {
  return (
    <div className="space-y-12">
      {/* Font Families */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Font Families</h3>
        <div className="grid gap-4">
          {fontFamilies.map((font) => (
            <div key={font.variable} className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
              <h4 className="font-medium mb-1">{font.name}</h4>
              <p className="text-sm text-[var(--muted-foreground)] mb-2">{font.usage}</p>
              <div className="flex flex-wrap gap-2">
                <code className="text-xs bg-[white/5] px-2 py-1 rounded">
                  {font.variable}
                </code>
                <span className="text-xs text-[var(--muted-foreground)]">Weights: {font.weights.join(", ")}</span>
                <span className="text-xs text-[var(--muted-foreground)]">{font.source}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typography Scale */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Typography Scale</h3>
        <div className="space-y-4">
          {typographyScale.map((typ, idx) => (
            <div key={idx} className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
              <div className="flex items-baseline gap-4 mb-2">
                <span className="text-sm font-medium">
                  {typ.size}
                  {typ.lineHeight && ` / ${typ.lineHeight}`}
                </span>
                <span className="text-xs text-[var(--muted-foreground)]">Weights: {typ.weight}</span>
              </div>
              <p className="text-sm text-[var(--muted-foreground)]">{typ.usage}</p>
              
              {/* Preview */}
              <div className="mt-3 space-y-1 border-t border-[var(--border)] pt-3">
                <p className="text-xs font-normal">400: The quick brown fox jumps</p>
                <p className="text-xs font-medium">500: The quick brown fox jumps</p>
                <p className="text-xs font-bold">700: The quick brown fox jumps</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Density Notes */}
      <div className="p-4 bg-[emerald-500/10] border border-[var(--brand-accent)] rounded-lg">
        <h4 className="font-medium mb-2 text-sm">Design Density</h4>
        <p className="text-sm text-[var(--muted-foreground)]">
          Freelance OS uses a high-density typographic scale: base UI operates at <code>text-xs</code> (12px) 
          and <code>text-sm</code> (14px), with <code>text-[11px]</code> and <code>text-[10px]</code> for very small UI.
        </p>
      </div>
    </div>
  );
}
