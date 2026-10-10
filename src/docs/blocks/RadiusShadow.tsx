import { projectTheme, tailwindTheme, readVar } from "../tokens/source";
import { useMeasured } from "../lib/use-measured";
import { Mono, Panel } from "./ui";

// Rayons lus dans le @theme de globals.css ; ombres dans les valeurs par défaut Tailwind.
const RADII = projectTheme.filter((d) => /^radius-/.test(d.name));
const SHADOWS = tailwindTheme.filter((d) => /^shadow(-|$)/.test(d.name));

type Measure = { computed: string; measured: boolean };

export function RadiusShadow() {
  const base = useMeasured<string>(() => readVar("radius"), "");
  const radii = useMeasured<Record<string, Measure>>(
    () =>
      Object.fromEntries(
        RADII.map((d) => {
          const computed = readVar(d.name);
          return [d.name, { computed, measured: computed !== "" }];
        }),
      ),
    {},
  );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Rayons</h3>
        <p className="text-xs text-muted-foreground">
          Rayon de base (legacy, non utilisé par les sémantiques) : <Mono>--radius = {base || "non définie"}</Mono>
        </p>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {RADII.map((d) => {
            const m = radii[d.name];
            const shown = m?.measured ? m.computed : d.raw;
            return (
              <Panel key={d.name} className="space-y-3">
                <div className="h-20 border border-primary bg-primary/10" style={{ borderRadius: `var(--${d.name}, ${d.raw})` }} />
                <p className="text-sm">--{d.name}</p>
                <Mono>source : {d.raw}</Mono>
                <Mono>calculée : {shown || "non définie"}</Mono>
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
