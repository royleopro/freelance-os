import type { ComponentType } from "react";
import * as LucideIcons from "lucide-react";

// Fichiers source du projet (hors doc) lus à la compilation.
const sources = import.meta.glob<string>(["../../**/*.{ts,tsx}", "!../../docs/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const IMPORT_RE = /import\s*(?:type\s*)?\{([^}]+)\}\s*from\s*["']lucide-react["']/g;

/** Noms d'icônes lucide réellement importés dans le projet. */
export function usedIconNames(): string[] {
  const names = new Set<string>();
  for (const src of Object.values(sources)) {
    for (const m of src.matchAll(IMPORT_RE)) {
      for (const part of m[1].split(",")) {
        const name = part.trim().split(/\s+as\s+/)[0].replace(/^type\s+/, "").trim();
        if (name) names.add(name);
      }
    }
  }
  return [...names].filter((n) => n in LucideIcons).sort();
}

export function getIcon(name: string): ComponentType<{ className?: string }> | undefined {
  return (LucideIcons as unknown as Record<string, ComponentType<{ className?: string }>>)[name];
}
