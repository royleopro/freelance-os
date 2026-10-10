import { tailwindTheme } from "../tokens/source";
import { useMeasured } from "../lib/use-measured";
import { Mono, Panel } from "./ui";

// Échelle native Tailwind v4 : les rayons du projet ne sont pas redéfinis dans globals.css.
const RADII = tailwindTheme.filter((d) => /^radius-[a-z0-9]+$/.test(d.name));
const SHADOWS = tailwindTheme.filter((d) => /^shadow(-|$)/.test(d.name));

/** Rayon résolu en px : mesuré sur un élément temporaire styled avec la variable. */
function measureRadiusPx(name: string): number {
  const el = document.createElement("div");
  el.style.borderRadius = `var(--${name})`;
  document.body.appendChild(el);
  const px = parseFloat(getComputedStyle(el).borderRadius);
  el.remove();
  return Number.isFinite(px) ? px : NaN;
}

const formatRem = (rem: number) => `${Number(rem.toFixed(4))}rem`;

export function RadiusShadow() {
  const radii = useMeasured<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    for (const d of RADII) out[d.name] = measureRadiusPx(d.name);
    return out;
  }, {});
  const rootPx = useMeasured<number>(
    () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
    16,
  );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Rayons (échelle native Tailwind v4)</h3>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {RADII.map((d) => {
            const px = radii[d.name];
            return (
              <Panel key={d.name} className="space-y-3">
                <div className="h-20 border border-primary bg-primary/10" style={{ borderRadius: `var(--${d.name})` }} />
                <p className="text-sm">--{d.name}</p>
                <p>
                  <Mono>{Number.isFinite(px) ? formatRem(px / rootPx) : "non mesuré"}</Mono>
                </p>
                <p>
                  <Mono>{Number.isFinite(px) ? `${px}px` : ""}</Mono>
                </p>
              </Panel>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Ombres</h3>
        {SHADOWS.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune ombre définie.</p>
        ) : (
          <div className="grid grid-cols-2 gap-6 p-2 md:grid-cols-3">
            {SHADOWS.map((d) => (
              <div key={d.name} className="space-y-3">
                <div className="h-20 rounded-lg bg-card" style={{ boxShadow: d.raw }} />
                <p className="text-sm">--{d.name}</p>
                <Mono>{d.raw}</Mono>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
