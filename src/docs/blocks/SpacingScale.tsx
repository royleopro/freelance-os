import { useRef } from "react";
import { usedSpacingSteps } from "../tokens/usage";
import { readVar } from "../tokens/source";
import { useMeasured } from "../lib/use-measured";
import { Mono, Panel } from "./ui";

const STEPS = usedSpacingSteps();

/** Largeur réelle d'une barre `calc(var(--spacing) * n)`, mesurée dans son contexte. */
function Bar({ step, onMeasure }: { step: number; onMeasure?: (px: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMeasured<number>(() => {
    const w = ref.current?.getBoundingClientRect().width ?? 0;
    onMeasure?.(w);
    return w;
  }, 0);
  return (
    <div className="grid grid-cols-[4rem_1fr_5rem] items-center gap-3 text-xs">
      <Mono>{step}</Mono>
      <div ref={ref} className="h-3 rounded-sm bg-primary" style={{ width: `calc(var(--spacing) * ${step})` }} />
      <span className="tabular-nums text-muted-foreground">{px.toFixed(0)} px</span>
    </div>
  );
}

function DensityColumn({ context, widths }: { context: "site" | "crm"; widths: Record<number, number> }) {
  return (
    <div data-context={context} className="space-y-2">
      <p className="text-sm font-semibold">{context === "site" ? "Site" : "CRM"}</p>
      {STEPS.map((s) => (
        <Bar key={s} step={s} onMeasure={(px) => (widths[s] = px)} />
      ))}
    </div>
  );
}

export function SpacingScale() {
  const base = useMeasured<string>(() => readVar("spacing"), "");
  const siteWidths: Record<number, number> = {};
  const crmWidths: Record<number, number> = {};
  const delta = useMeasured<number>(() => {
    let d = 0;
    for (const s of STEPS) d += Math.abs((siteWidths[s] ?? 0) - (crmWidths[s] ?? 0));
    return d;
  }, 0);

  return (
    <div className="space-y-8">
      <Panel>
        <p className="text-sm">
          Unité de base : <Mono>--spacing = {base || "non définie"}</Mono>. Les valeurs ci-dessous sont les pas réellement
          utilisés dans les classes du projet.
        </p>
      </Panel>

      <Panel className="space-y-3">
        <h3 className="text-sm font-semibold">Échelle</h3>
        {STEPS.map((s) => (
          <Bar key={s} step={s} />
        ))}
      </Panel>

      <Panel className="space-y-3">
        <h3 className="text-sm font-semibold">Site vs CRM</h3>
        <div className="grid gap-6 md:grid-cols-2">
          <DensityColumn context="site" widths={siteWidths} />
          <DensityColumn context="crm" widths={crmWidths} />
        </div>
        <p className="text-xs text-muted-foreground">
          {delta === 0
            ? "Écart mesuré : 0 px. Aucune variable de densité ne dépend de data-context dans le code, les deux colonnes sont identiques."
            : `Écart mesuré : ${delta.toFixed(0)} px cumulés entre Site et CRM.`}
        </p>
      </Panel>
    </div>
  );
}
