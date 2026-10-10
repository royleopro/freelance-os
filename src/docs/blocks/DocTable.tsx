import type { CSSProperties, ReactNode } from "react";
import { Panel } from "./ui";

// Styles inline : les feuilles de Storybook (non couchées) l'emportent sur les classes Tailwind.
const TEXT: CSSProperties = { color: "var(--foreground)", background: "transparent" };
const HEAD: CSSProperties = { color: "var(--muted-foreground)", background: "transparent" };
const BORDER: CSSProperties = { borderColor: "var(--border)" };

/** Tableau de documentation : colonnes et lignes passées en props, sans Markdown. */
export function DocTable({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  return (
    <Panel className="overflow-x-auto p-0">
      <table className="w-full text-left text-sm" style={{ ...TEXT, background: "transparent" }}>
        <thead className="text-xs">
          <tr style={HEAD}>
            {columns.map((c) => (
              <th key={c} className="border-b px-3 py-2 font-medium" style={{ ...HEAD, ...BORDER }}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t" style={{ ...TEXT, ...BORDER }}>
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-top" style={TEXT}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
