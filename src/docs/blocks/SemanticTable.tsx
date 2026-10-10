import { semanticLight, semanticDark, aliasTarget, readVar } from "../tokens/source";
import { looksLikeColor } from "../tokens/color";
import { useMeasured } from "../lib/use-measured";
import { useDocGlobals } from "../lib/doc-globals";
import { Mono } from "./ui";

type Row = { name: string; points: string; resolved: string; isColor: boolean };

/** Les 36 sémantiques du mode courant : pointe vers la primitive et la valeur résolue. */
export function SemanticTable() {
  const { theme } = useDocGlobals();
  const rows = useMeasured<Row[]>(() => {
    const source = theme === "light" ? semanticLight : semanticDark;
    return source.map((d) => {
      const target = aliasTarget(d.raw);
      const resolved = readVar(d.name);
      return {
        name: d.name,
        points: target ? `--${target}` : d.raw,
        resolved,
        isColor: looksLikeColor(resolved),
      };
    });
  }, []);

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Mode affiché : <Mono>{theme === "light" ? "Light (:root)" : "Dark (.dark)"}</Mono>
      </p>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-card text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Token</th>
              <th className="px-3 py-2 font-medium">Aperçu</th>
              <th className="px-3 py-2 font-medium">Pointe vers</th>
              <th className="px-3 py-2 font-medium">Valeur résolue</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-border">
                <td className="px-3 py-2 font-mono text-xs">--{r.name}</td>
                <td className="px-3 py-2">
                  {r.isColor ? (
                    <div className="h-6 w-12 rounded-md border border-border" style={{ background: `var(--${r.name})` }} />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <Mono>{r.points}</Mono>
                </td>
                <td className="px-3 py-2">
                  <Mono>{r.resolved || "non définie"}</Mono>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
