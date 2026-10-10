import { semanticLight, readVar } from "../tokens/source";
import { contrastRatio, composite, grade, toRgba, type Grade } from "../tokens/color";
import { useMeasured } from "../lib/use-measured";
import { Mono } from "./ui";

type Pair = { fg: string; bg: string; ratio: number | null; grade: Grade | null };

const GRADE_CLASS: Record<Grade, string> = {
  AAA: "bg-status-success text-background",
  AA: "bg-status-warning text-background",
  Échec: "bg-destructive text-white",
};

/**
 * Paires dérivées des noms des sémantiques : `X-foreground` ↔ `X`, plus `foreground` ↔ `background`.
 * Aucune liste manuelle de paires.
 */
function derivePairs(): [string, string][] {
  const names = new Set(semanticLight.map((d) => d.name));
  const pairs: [string, string][] = [];
  for (const n of names) {
    if (n === "foreground") {
      if (names.has("background")) pairs.push(["foreground", "background"]);
      continue;
    }
    if (n.endsWith("-foreground")) {
      const base = n.slice(0, -"-foreground".length);
      if (names.has(base)) pairs.push([n, base]);
    }
  }
  return pairs;
}

export function ContrastPairs() {
  const pairs = useMeasured<Pair[]>(() => {
    const pageBg = toRgba(readVar("background"));
    return derivePairs().map(([fgName, bgName]) => {
      const bgRaw = toRgba(readVar(bgName));
      const fgRaw = toRgba(readVar(fgName));
      if (!bgRaw || !fgRaw || !pageBg) return { fg: fgName, bg: bgName, ratio: null, grade: null };
      const bg = bgRaw[3] < 1 ? composite(bgRaw, pageBg) : bgRaw;
      const fg = fgRaw[3] < 1 ? composite(fgRaw, bg) : fgRaw;
      const ratio = contrastRatio(fg, bg);
      return { fg: fgName, bg: bgName, ratio, grade: grade(ratio) };
    });
  }, []);

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-card text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Aperçu</th>
            <th className="px-3 py-2 font-medium">Texte / fond</th>
            <th className="px-3 py-2 font-medium">Ratio</th>
            <th className="px-3 py-2 font-medium">Niveau</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map((p) => (
            <tr key={`${p.fg}-${p.bg}`} className="border-t border-border">
              <td className="px-3 py-2">
                <div
                  className="inline-flex h-8 items-center rounded-md px-3 text-sm font-medium"
                  style={{ color: `var(--${p.fg})`, background: `var(--${p.bg})` }}
                >
                  Aa Texte
                </div>
              </td>
              <td className="px-3 py-2">
                <Mono>
                  --{p.fg} / --{p.bg}
                </Mono>
              </td>
              <td className="px-3 py-2 tabular-nums">{p.ratio === null ? "—" : `${p.ratio.toFixed(2)} : 1`}</td>
              <td className="px-3 py-2">
                {p.grade && (
                  <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${GRADE_CLASS[p.grade]}`}>{p.grade}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
        Seuils WCAG 2.1, texte normal : AAA ≥ 7 : 1, AA ≥ 4,5 : 1. En dessous : échec.
      </p>
    </div>
  );
}
