import type { BadgeVariant } from "@/components/ui/badge";
import type { Etiquette } from "@/lib/types";

export const etiquetteConfig: Record<
  Etiquette,
  { label: string; variant: BadgeVariant; color: string }
> = {
  "projet": {
    label: "Projet",
    variant: "secondary",
    color: "hsl(170 55% 45%)",
  },
  "prospection": {
    label: "Prospection",
    variant: "secondary",
    color: "hsl(48 80% 55%)",
  },
  "wireframe": {
    label: "Wireframe",
    variant: "secondary",
    color: "hsl(230 60% 60%)",
  },
  "communication": {
    label: "Communication",
    variant: "secondary",
    color: "hsl(200 75% 55%)",
  },
  "design ui": {
    label: "Design UI",
    variant: "secondary",
    color: "hsl(270 60% 60%)",
  },
  "réunion": {
    label: "Réunion",
    variant: "secondary",
    color: "hsl(25 80% 55%)",
  },
  "analyse": {
    label: "Analyse",
    variant: "secondary",
    color: "hsl(190 70% 50%)",
  },
  "organisation": {
    label: "Organisation",
    variant: "secondary",
    color: "hsl(215 15% 55%)",
  },
  "administration": {
    label: "Administration",
    variant: "secondary",
    color: "hsl(30 10% 50%)",
  },
  "brainstorming": {
    label: "Brainstorming",
    variant: "secondary",
    color: "hsl(330 65% 55%)",
  },
  "formation": {
    label: "Formation",
    variant: "secondary",
    color: "hsl(217 70% 55%)",
  },
  "tests utilisateurs": {
    label: "Tests utilisateurs",
    variant: "secondary",
    color: "hsl(0 65% 55%)",
  },
  "design system": {
    label: "Design System",
    variant: "secondary",
    color: "hsl(260 55% 60%)",
  },
  "prototypage": {
    label: "Prototypage",
    variant: "secondary",
    color: "hsl(350 65% 55%)",
  },
  "mail/discussion": {
    label: "Mail/Discussion",
    variant: "secondary",
    color: "hsl(220 65% 55%)",
  },
  "study case": {
    label: "Study Case",
    variant: "secondary",
    color: "hsl(160 50% 45%)",
  },
  "facturation": {
    label: "Facturation",
    variant: "secondary",
    color: "hsl(85 60% 50%)",
  },
  "graphisme": {
    label: "Graphisme",
    variant: "secondary",
    color: "hsl(290 60% 55%)",
  },
  "outillage": {
    label: "Outillage",
    variant: "secondary",
    color: "hsl(38 80% 55%)",
  },
  "design thinking": {
    label: "Design Thinking",
    variant: "secondary",
    color: "hsl(340 55% 55%)",
  },
  "maintenance": {
    label: "Maintenance",
    variant: "secondary",
    color: "hsl(35 70% 50%)",
  },
  "benchmark": {
    label: "Benchmark",
    variant: "secondary",
    color: "hsl(20 70% 50%)",
  },
  "veille": {
    label: "Veille",
    variant: "secondary",
    color: "hsl(240 50% 60%)",
  },
  "retouches UI/UX": {
    label: "Retouches UI/UX",
    variant: "secondary",
    color: "hsl(275 50% 55%)",
  },
  "code": {
    label: "Code",
    variant: "secondary",
    color: "hsl(152 60% 50%)",
  },
  "autre": {
    label: "Autre",
    variant: "secondary",
    color: "hsl(240 5% 50%)",
  },
};

const fallback = {
  label: "Autre",
  variant: "secondary",
  color: "hsl(240 5% 50%)",
};

/** Safe lookup — returns fallback for unknown etiquettes */
export function getEtiquette(key: string) {
  return etiquetteConfig[key as Etiquette] ?? { ...fallback, label: key };
}

/** All valid etiquette keys */
export const ETIQUETTES = Object.keys(etiquetteConfig) as Etiquette[];

// Lookup map: normalized (lowercase, no accents) → canonical DB value
const normalizeMap = new Map<string, Etiquette>();
for (const key of ETIQUETTES) {
  // exact
  normalizeMap.set(key, key);
  // lowercase
  normalizeMap.set(key.toLowerCase(), key);
  // lowercase + strip accents
  const stripped = key
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  normalizeMap.set(stripped, key);
}

/**
 * Normalize a raw etiquette string to a valid DB value.
 * Matches case-insensitively and accent-insensitively.
 * Returns "autre" if no match found.
 */
export function normalizeEtiquette(raw: string): Etiquette {
  const trimmed = raw.trim();
  if (!trimmed) return "autre";

  // Try exact, then lowercase, then stripped accents
  const lower = trimmed.toLowerCase();
  const stripped = lower.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  return normalizeMap.get(trimmed)
    ?? normalizeMap.get(lower)
    ?? normalizeMap.get(stripped)
    ?? "autre";
}
