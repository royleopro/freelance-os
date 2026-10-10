import { projectTheme, tailwindTheme, referencedNativeColors, readVar } from "../tokens/source";
import { useMeasured } from "../lib/use-measured";
import { Mono, Panel } from "./ui";

type Swatch = { name: string; value: string; measured: boolean };

const stepOf = (name: string) => Number(name.split("-").pop());

// Échelle brand : lue dans le @theme de globals.css.
const BRAND_NAMES = projectTheme
  .map((d) => d.name)
  .filter((n) => /^color-brand-\d+$/.test(n))
  .sort((a, b) => stepOf(a) - stepOf(b));

// Familles natives : celles que les sémantiques référencent, groupées par famille.
const NATIVE_GROUPS: Record<string, string[]> = {};
for (const n of referencedNativeColors()) {
  const family = n.replace(/^color-/, "").replace(/-\d+$/, "");
  (NATIVE_GROUPS[family] ??= []).push(n);
}
for (const list of Object.values(NATIVE_GROUPS)) list.sort((a, b) => stepOf(a) - stepOf(b));

/** Valeur calculée ; si Storybook n'a pas émis la variable, on affiche la valeur du fichier source. */
function swatch(name: string, source: string): Swatch {
  const computed = readVar(name);
  return computed ? { name, value: computed, measured: true } : { name, value: source, measured: false };
}

function SwatchCard({ s }: { s: Swatch }) {
  return (
    <div className="space-y-1" title={`--${s.name}: ${s.value}`}>
      <div className="h-10 rounded-sm border border-border" style={{ background: `var(--${s.name})` }} />
      <p className="truncate text-[10px] text-muted-foreground">{s.name.replace(/^color-/, "")}</p>
      {!s.measured && <p className="text-[10px] text-muted-foreground">source</p>}
    </div>
  );
}

export function PrimitivePalette() {
  const brand = useMeasured<Swatch[]>(
    () => BRAND_NAMES.map((n) => swatch(n, projectTheme.find((d) => d.name === n)?.raw ?? "")),
    [],
  );
  const native = useMeasured<Record<string, Swatch[]>>(() => {
    const out: Record<string, Swatch[]> = {};
    for (const [family, names] of Object.entries(NATIVE_GROUPS)) {
      out[family] = names.map((n) => swatch(n, tailwindTheme.find((d) => d.name === n)?.raw ?? ""));
    }
    return out;
  }, {});

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Brand</h3>
        <div className="grid grid-cols-6 gap-2 md:grid-cols-11">
          {brand.map((s) => (
            <SwatchCard key={s.name} s={s} />
          ))}
        </div>
        <Panel>
          <p className="text-xs text-muted-foreground">
            Les pas de brand non utilisés par une sémantique ne sont pas émis par Tailwind : ils sont alors affichés depuis la source (<Mono>globals.css</Mono>).
          </p>
        </Panel>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Palettes natives Tailwind v4 utilisées par les sémantiques</h3>
        {Object.entries(native).map(([family, swatches]) => (
          <div key={family} className="space-y-1">
            <p className="text-xs font-medium capitalize text-muted-foreground">{family}</p>
            <div className="grid grid-cols-6 gap-2 md:grid-cols-11">
              {swatches.map((s) => (
                <SwatchCard key={s.name} s={s} />
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
