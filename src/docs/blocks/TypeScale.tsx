import { useRef, type CSSProperties } from "react";
import { tailwindTheme, projectTheme } from "../tokens/source";
import { useMeasured } from "../lib/use-measured";
import { Mono, Panel } from "./ui";

type Computed = { fontSize: string; lineHeight: string; fontWeight: string; fontFamily: string };
const EMPTY: Computed = { fontSize: "", lineHeight: "", fontWeight: "", fontFamily: "" };

const SIZE_NAMES = tailwindTheme.map((d) => d.name).filter((n) => /^text-[a-z0-9]+$/.test(n));
const FAMILY_NAMES = projectTheme.filter((d) => /^font-(sans|heading|display|mono)$/.test(d.name));
const WEIGHT_NAMES = tailwindTheme.map((d) => d.name).filter((n) => /^font-weight-[a-z]+$/.test(n));

/** Ligne de typo : les valeurs sont lues sur l'élément rendu, pas recopiées. */
function TypeRow({ label, style, sample }: { label: string; style: CSSProperties; sample: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const computed = useMeasured<Computed>(() => {
    const el = ref.current;
    if (!el) return EMPTY;
    const s = getComputedStyle(el);
    return { fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, fontFamily: s.fontFamily };
  }, EMPTY);

  return (
    <div className="grid gap-3 border-t border-border py-4 first:border-t-0 md:grid-cols-[12rem_1fr_14rem] md:items-center">
      <div className="space-y-1">
        <Mono>{label}</Mono>
      </div>
      <p ref={ref} style={style} className="truncate">
        {sample}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-xs text-muted-foreground">
        <dt>taille</dt>
        <dd className="tabular-nums text-foreground">{computed.fontSize}</dd>
        <dt>interligne</dt>
        <dd className="tabular-nums text-foreground">{computed.lineHeight}</dd>
        <dt>graisse</dt>
        <dd className="tabular-nums text-foreground">{computed.fontWeight}</dd>
      </dl>
    </div>
  );
}

function FamilyRow({ name, raw }: { name: string; raw: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const family = useMeasured<string>(() => (ref.current ? getComputedStyle(ref.current).fontFamily : ""), "");
  return (
    <div className="grid gap-3 border-t border-border py-4 first:border-t-0 md:grid-cols-[12rem_1fr_14rem] md:items-center">
      <Mono>--{name}</Mono>
      <p ref={ref} style={{ fontFamily: `var(--${name})`, fontSize: "var(--text-lg)" }} className="truncate">
        Freelance OS, 0123456789 €
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-xs text-muted-foreground">
        <dt>source</dt>
        <dd className="break-all text-foreground">{raw}</dd>
        <dt>calculée</dt>
        <dd className="break-all text-foreground">{family || "non définie"}</dd>
      </dl>
    </div>
  );
}

export function TypeScale() {
  return (
    <div className="space-y-8">
      <Panel>
        <h3 className="mb-2 text-sm font-semibold">Échelle</h3>
        {SIZE_NAMES.map((name) => {
          const key = name.replace(/^text-/, "");
          return (
            <TypeRow
              key={name}
              label={`text-${key}`}
              style={{ fontSize: `var(--${name})`, lineHeight: `var(--${name}--line-height)` }}
              sample="Facture n° 2026-042, 1 250 €"
            />
          );
        })}
      </Panel>

      <Panel>
        <h3 className="mb-2 text-sm font-semibold">Graisses</h3>
        {WEIGHT_NAMES.map((name) => (
          <TypeRow
            key={name}
            label={`font-${name.replace(/^font-weight-/, "")}`}
            style={{ fontWeight: `var(--${name})`, fontSize: "var(--text-lg)" }}
            sample="Client prioritaire"
          />
        ))}
      </Panel>

      <Panel>
        <h3 className="mb-2 text-sm font-semibold">Familles</h3>
        {FAMILY_NAMES.map((d) => (
          <FamilyRow key={d.name} name={d.name} raw={d.raw} />
        ))}
      </Panel>
    </div>
  );
}
