import { useSyncExternalStore } from "react";
import { getChannel } from "storybook/preview-api";
import { fontClassNames } from "../../app/fonts";

export type DocGlobals = { theme: string; context: string };

const DEFAULTS: DocGlobals = { theme: "dark", context: "site" };

/** Applique les sélecteurs à <html> : classe `.dark` et `data-context`. */
export function applyDocGlobals({ theme, context }: Partial<DocGlobals>) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme !== "light");
  root.dataset.context = context === "crm" ? "crm" : "site";
  root.classList.add(...fontClassNames);
}

// Les hooks Storybook ne fonctionnent pas dans les pages Docs : on lit l'URL
// puis on écoute le canal, ce qui couvre aussi les blocs MDX.
function readUrlGlobals(): DocGlobals {
  if (typeof window === "undefined") return DEFAULTS;
  const raw = new URLSearchParams(window.location.search).get("globals") ?? "";
  const parsed = Object.fromEntries(raw.split(";").filter(Boolean).map((p) => p.split(":")));
  return { theme: parsed.theme ?? DEFAULTS.theme, context: parsed.context ?? DEFAULTS.context };
}

let state: DocGlobals = readUrlGlobals();
const listeners = new Set<() => void>();

function setState(next: DocGlobals) {
  if (next.theme === state.theme && next.context === state.context) return;
  state = next;
  applyDocGlobals(state);
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  applyDocGlobals(state);
  getChannel()?.on("globalsUpdated", ({ globals }: { globals: Record<string, unknown> }) => {
    setState({
      theme: String(globals.theme ?? DEFAULTS.theme),
      context: String(globals.context ?? DEFAULTS.context),
    });
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Sélecteurs courants (Thème / Contexte) ; mis à jour quand la barre d'outils change. */
export function useDocGlobals(): DocGlobals {
  return useSyncExternalStore(subscribe, () => state, () => DEFAULTS);
}
