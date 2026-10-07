"use client";

import { radiusScale, spacingScale, componentHeights } from "../_data/tokens";

export function RadiusSpacingSection() {
  return (
    <div className="space-y-12">
      {/* Border Radius Scale */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Border Radius Scale</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-6">
          Base value: <code className="bg-[white/5] px-1">0.75rem (12px)</code>, multiplied by scale factors.
        </p>
        <div className="grid gap-4">
          {radiusScale.map((radius) => (
            <div key={radius.name} className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-20 h-20">
                  <div
                    className="w-full h-full bg-brand-accent"
                    style={{
                      borderRadius: radius.name === "full" ? "9999px" : radius.value.split(" ")[0] + "rem",
                    }}
                  />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-sm">
                    <code className="bg-[white/5] px-1">rounded-{radius.name}</code>
                  </h4>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    {radius.baseValue} × {radius.multiplier} = {radius.value}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">{radius.usage}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Spacing Scale */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Spacing Scale</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-6">
          Used for gap, margin, padding. Most common: <code className="bg-[white/5] px-1">gap-2</code>, 
          <code className="bg-[white/5] px-1 ml-1">gap-4</code>, 
          <code className="bg-[white/5] px-1 ml-1">p-6</code> (page padding).
        </p>
        <div className="grid gap-4">
          {spacingScale.slice(0, 8).map((space) => (
            <div key={space.name} className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 bg-brand-accent rounded flex items-center justify-center text-xs font-mono text-[var(--background)]" style={{
                  width: `${Math.max(24, parseInt(space.value) * 4)}px`,
                  height: "24px",
                }}>
                  {parseInt(space.value) > 0 && space.name}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-sm">
                    gap-{space.name} / p-{space.name}
                  </h4>
                  <p className="text-xs text-[var(--muted-foreground)]">{space.value}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{space.usage}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Component Heights */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Component Heights</h3>
        <div className="grid gap-4">
          {componentHeights.map((height) => (
            <div key={height.name} className="p-4 bg-[var(--card)] rounded-lg border border-[var(--border)]">
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 bg-brand-accent rounded flex items-center justify-center text-xs font-mono text-[var(--background)] px-3" style={{
                  height: height.px,
                }}>
                  {height.value}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-sm">
                    <code className="bg-[white/5] px-1">{height.value}</code>
                  </h4>
                  <p className="text-xs text-[var(--muted-foreground)]">{height.px}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{height.usage}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
