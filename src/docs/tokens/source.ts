// Source unique des tokens : lus à la compilation depuis les fichiers CSS réels.
// Ne jamais recopier une valeur à la main dans la doc.
import globalsCss from "../../app/globals.css?raw";
import tailwindThemeCss from "tailwindcss/theme.css?raw";

export type Decl = { name: string; raw: string };

const DECL = /--([a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;

// Contenu du premier bloc `header { ... }`, accolades comptées.
function extractBlock(css: string, header: string): string {
  const start = css.indexOf(header);
  if (start === -1) return "";
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  return "";
}

function parseDecls(body: string): Decl[] {
  return [...body.matchAll(DECL)].map((m) => ({ name: m[1], raw: m[2].replace(/\s+/g, " ").trim() }));
}

// globals.css : le premier `:root`, `.dark`, `@theme` et `@theme inline` sont les tokens actifs.
// Le bloc LEGACY est placé en fin de fichier et n'est donc jamais lu ici.
const LEGACY_HEADER = "LEGACY :";
if (globalsCss.indexOf(LEGACY_HEADER) === -1) throw new Error("globals.css : marqueur LEGACY introuvable");

/** Sémantiques Light (`:root`). */
export const semanticLight: Decl[] = parseDecls(extractBlock(globalsCss, ":root {"));
/** Sémantiques Dark (`.dark`). */
export const semanticDark: Decl[] = parseDecls(extractBlock(globalsCss, ".dark {"));
/** Brand, rayons, polices (`@theme`). */
export const projectTheme: Decl[] = parseDecls(extractBlock(globalsCss, "@theme {"));
/** Exposition Tailwind des sémantiques (`@theme inline`). */
export const projectThemeInline: Decl[] = parseDecls(extractBlock(globalsCss, "@theme inline {"));
/** Valeurs par défaut Tailwind v4 (texte, graisses, ombres). */
export const tailwindTheme: Decl[] = parseDecls(extractBlock(tailwindThemeCss, "@theme default {"));

/** Si la valeur brute est `var(--x)`, renvoie `x`. */
export function aliasTarget(raw: string): string | null {
  const m = /^var\(--([a-zA-Z0-9-]+)\)$/.exec(raw);
  return m ? m[1] : null;
}

/** Primitives natives Tailwind référencées par les sémantiques (`var(--color-…)`). */
export function referencedNativeColors(): string[] {
  const names = new Set<string>();
  for (const d of [...semanticLight, ...semanticDark]) {
    for (const m of d.raw.matchAll(/var\(--(color-[a-z]+-\d+|color-white|color-black)\)/g)) names.add(m[1]);
  }
  return [...names];
}

/** Lit la valeur résolue d'une variable CSS au moment de l'affichage. */
export function readVar(name: string): string {
  if (typeof document === "undefined") return "";
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

