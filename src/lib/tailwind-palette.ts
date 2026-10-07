/**
 * TAILWIND PALETTE — Source Unique Centralisée
 *
 * Ce fichier est la source de vérité pour TOUS les tokens Tailwind.
 * Utilisé par:
 * - globals.css (@theme inline)
 * - tokens.ts (design system)
 * - Componets React (import direct)
 * - Figma (export + sync)
 *
 * Générée à partir du fichier Figma TailwindCSS Design System
 * (https://www.figma.com/design/zzqnlORKgXOrWByUNIVvKT)
 */

// ============ COLORS — TAILWIND COMPLETE PALETTE ============
export const colors = {
  // Grayscale
  slate: {
    "50": "#f8fafc",
    "100": "#f1f5f9",
    "200": "#e2e8f0",
    "300": "#cbd5e1",
    "400": "#94a3b8",
    "500": "#64748b",
    "600": "#475569",
    "700": "#334155",
    "800": "#1e293b",
    "900": "#0f172a",
    "950": "#020617",
  },
  // Primary colors
  red: {
    "50": "#fef2f2",
    "100": "#fee2e2",
    "200": "#fecaca",
    "300": "#fca5a5",
    "400": "red-400",
    "500": "var(--destructive)",
    "600": "#dc2626",
    "700": "#b91c1c",
    "800": "#991b1b",
    "900": "#7f1d1d",
    "950": "#4c0519",
  },
  green: {
    "50": "#f0fdf4",
    "100": "#dcfce7",
    "200": "#bbf7d0",
    "300": "#86efac",
    "400": "#4ade80",
    "500": "#22c55e",
    "600": "#16a34a",
    "700": "#15803d",
    "800": "#166534",
    "900": "#145231",
    "950": "#052e16",
  },
  emerald: {
    "50": "#f0fdf4",
    "100": "#dbeafe",
    "200": "#a7f3d0",
    "300": "#6ee7b7",
    "400": "#2dd4bf",
    "500": "emerald-500",
    "600": "#059669",
    "700": "#047857",
    "800": "#065f46",
    "900": "#064e3b",
    "950": "#022c1d",
  },
  blue: {
    "50": "#eff6ff",
    "100": "#dbeafe",
    "200": "#bfdbfe",
    "300": "#93c5fd",
    "400": "blue-400",
    "500": "#3b82f6",
    "600": "#2563eb",
    "700": "#1d4ed8",
    "800": "#1e40af",
    "900": "#1e3a8a",
    "950": "#0c2340",
  },
  amber: {
    "50": "#fffbeb",
    "100": "#fef3c7",
    "200": "#fde68a",
    "300": "#fcd34d",
    "400": "amber-400",
    "500": "#f59e0b",
    "600": "#d97706",
    "700": "#b45309",
    "800": "#92400e",
    "900": "#78350f",
    "950": "#451a03",
  },
  // Brand (Freelance OS)
  brand: {
    bg: "var(--background)",
    surface: "var(--card)",
    "surface-hover": "var(--brand-surface-hover)",
    accent: "var(--brand-accent)",
    "accent-hover": "var(--brand-accent-hover)",
    muted: "var(--muted-foreground)",
  },
} as const;

// ============ SPACING ============
export const spacing = {
  "0": "0px",
  "1": "0.25rem",
  "2": "0.5rem",
  "3": "0.75rem",
  "4": "1rem",
  "6": "1.5rem",
  "8": "2rem",
  "12": "3rem",
  "16": "4rem",
  "24": "6rem",
} as const;

// ============ BORDER RADIUS (FROM FIGMA) ============
export const borderRadius = {
  none: "0px",
  xs: "2px",
  sm: "4px",
  md: "6px",
  lg: "8px",
  xl: "12px",
  "2xl": "16px",
  "3xl": "24px",
  full: "9999px",
} as const;

// ============ OPACITY (FROM FIGMA) ============
export const opacity = {
  "0": "0",
  "5": "0.05",
  "10": "0.1",
  "20": "0.2",
  "25": "0.25",
  "50": "0.5",
  "75": "0.75",
  "100": "1",
} as const;

// ============ EXPORT COMPLETE PALETTE ============
export const tailwindPalette = {
  colors,
  spacing,
  borderRadius,
  opacity,
} as const;

export type Colors = typeof colors;
export type ColorKey = keyof typeof colors;
