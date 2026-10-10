import type { ComponentType, CSSProperties, ReactNode } from "react";
import { projectThemeInline, semanticDark, semanticLight } from "../tokens/source";
import { Panel } from "./ui";

type StoriesMeta = {
  component?: ComponentType<any>;
  args?: Record<string, unknown>;
  argTypes?: Record<string, { options?: readonly string[] }>;
};

/**
 * Redéfinit les sémantiques pour un sous-arbre, à partir des fichiers source.
 * Les `--color-*` (@theme inline) sont redéfinis aussi : ils sont calculés sur :root
 * et ne suivraient pas une redéfinition des seules sémantiques.
 */
function scopeStyle(mode: "light" | "dark"): CSSProperties {
  const semantics = mode === "light" ? semanticLight : semanticDark;
  const style: Record<string, string> = {};
  for (const d of semantics) style[`--${d.name}`] = d.raw;
  for (const d of projectThemeInline) {
    if (d.raw.startsWith("var(")) style[`--${d.name}`] = d.raw;
  }
  return style as CSSProperties;
}

/** Matrice des variantes d'un composant : une ligne par variante, Light et Dark côte à côte. */
export function VariantMatrix({
  meta,
  icon,
  axis = "variant",
  values: valuesProp,
  render,
}: {
  meta: StoriesMeta;
  icon?: ReactNode;
  axis?: string;
  values?: string[];
  render?: (value: string) => ReactNode;
}) {
  const Component = meta.component;
  const values = valuesProp ?? meta.argTypes?.[axis]?.options ?? [];
  const text = String(meta.args?.children ?? "Texte");

  if (!Component) return null;

  const cell = (mode: "light" | "dark", value: string) => (
    <div style={scopeStyle(mode)} className="flex items-center gap-3 rounded-lg bg-background p-3 text-foreground">
      {render ? render(value) : <Component {...{ [axis]: value }}>{text}</Component>}
      {icon && !render && (
        <Component {...{ [axis]: value }}>
          {icon}
          {text}
        </Component>
      )}
    </div>
  );

  return (
    <Panel className="space-y-2 overflow-x-auto">
      <div className="grid grid-cols-[8rem_1fr_1fr] items-center gap-3 text-xs text-muted-foreground">
        <span>{axis}</span>
        <span>Light</span>
        <span>Dark</span>
      </div>
      {values.map((value) => (
        <div key={value} className="grid grid-cols-[8rem_1fr_1fr] items-center gap-3">
          <span className="font-mono text-xs">{value}</span>
          {cell("light", value)}
          {cell("dark", value)}
        </div>
      ))}
    </Panel>
  );
}
