/**
 * Design tokens — source de vérité
 * Alignés sur src/app/globals.css et src/components/ui/*
 * Pas d'appels API, données statiques uniquement
 */

export type ColorToken = {
  name: string;
  value: string;
  variable: string;
  category: "brand" | "semantic" | "state" | "chart" | "sidebar";
  usage: string;
};

export type TypographyToken = {
  size: string;
  lineHeight?: string;
  weight: string;
  usage: string;
};

export type SpacingToken = {
  name: string;
  value: string;
  usage: string;
};

export type RadiusToken = {
  name: string;
  value: string;
  baseValue: string;
  multiplier: number;
  usage: string;
};

export const brandColors: ColorToken[] = [
  {
    name: "Brand BG",
    value: "var(--background)",
    variable: "--brand-bg",
    category: "brand",
    usage: "Page background, html root",
  },
  {
    name: "Brand Surface",
    value: "var(--card)",
    variable: "--brand-surface",
    category: "brand",
    usage: "Card, popover, elevated surfaces",
  },
  {
    name: "Brand Surface Hover",
    value: "var(--brand-surface-hover)",
    variable: "--brand-surface-hover",
    category: "brand",
    usage: "Hover state on dark surfaces",
  },
  {
    name: "Brand Accent",
    value: "var(--brand-accent)",
    variable: "--brand-accent",
    category: "brand",
    usage: "Primary action, focus indicator, success state",
  },
  {
    name: "Brand Accent Hover",
    value: "var(--brand-accent-hover)",
    variable: "--brand-accent-hover",
    category: "brand",
    usage: "Hover state on accent elements",
  },
  {
    name: "Brand Text",
    value: "#FFFFFF",
    variable: "--brand-text",
    category: "brand",
    usage: "Primary text",
  },
  {
    name: "Brand Muted",
    value: "var(--muted-foreground)",
    variable: "--brand-muted",
    category: "brand",
    usage: "Secondary text, disabled state, placeholder",
  },
  {
    name: "Brand Border",
    value: "var(--border)",
    variable: "--brand-border",
    category: "brand",
    usage: "Subtle borders, dividers",
  },
];

export const semanticColors: ColorToken[] = [
  {
    name: "Background",
    value: "var(--background)",
    variable: "--background",
    category: "semantic",
    usage: "Page & app background",
  },
  {
    name: "Foreground",
    value: "#FFFFFF",
    variable: "--foreground",
    category: "semantic",
    usage: "Primary text",
  },
  {
    name: "Card",
    value: "var(--card)",
    variable: "--card",
    category: "semantic",
    usage: "Card component background",
  },
  {
    name: "Card Foreground",
    value: "#FFFFFF",
    variable: "--card-foreground",
    category: "semantic",
    usage: "Card text",
  },
  {
    name: "Primary",
    value: "var(--brand-accent)",
    variable: "--primary",
    category: "semantic",
    usage: "Buttons, links, active states",
  },
  {
    name: "Primary Foreground",
    value: "var(--background)",
    variable: "--primary-foreground",
    category: "semantic",
    usage: "Text on primary background",
  },
  {
    name: "Secondary",
    value: "transparent",
    variable: "--secondary",
    category: "semantic",
    usage: "Secondary button variant (note: Button component uses var(--card) instead)",
  },
  {
    name: "Muted",
    value: "var(--card)",
    variable: "--muted",
    category: "semantic",
    usage: "Muted backgrounds",
  },
  {
    name: "Muted Foreground",
    value: "var(--muted-foreground)",
    variable: "--muted-foreground",
    category: "semantic",
    usage: "Disabled text, secondary labels",
  },
  {
    name: "Accent",
    value: "var(--brand-accent)",
    variable: "--accent",
    category: "semantic",
    usage: "Focus rings, highlights",
  },
  {
    name: "Accent Foreground",
    value: "var(--background)",
    variable: "--accent-foreground",
    category: "semantic",
    usage: "Text on accent background",
  },
  {
    name: "Destructive",
    value: "var(--destructive)",
    variable: "--destructive",
    category: "state",
    usage: "Delete, error, danger actions",
  },
  {
    name: "Border",
    value: "var(--border)",
    variable: "--border",
    category: "semantic",
    usage: "Borders, dividers (primary)",
  },
  {
    name: "Input",
    value: "var(--input)",
    variable: "--input",
    category: "semantic",
    usage: "Input field backgrounds",
  },
  {
    name: "Ring",
    value: "var(--brand-accent)",
    variable: "--ring",
    category: "semantic",
    usage: "Focus ring outline",
  },
];

export const chartColors: ColorToken[] = [
  {
    name: "Chart 1 (Primary)",
    value: "var(--brand-accent)",
    variable: "--chart-1",
    category: "chart",
    usage: "Primary chart series (green)",
  },
  {
    name: "Chart 2 (Dark)",
    value: "var(--card)",
    variable: "--chart-2",
    category: "chart",
    usage: "Secondary chart series (quasi-invisible on dark bg – DEBT)",
  },
  {
    name: "Chart 3 (Accent Tint)",
    value: "rgba(10,207,131,0.5)",
    variable: "--chart-3",
    category: "chart",
    usage: "Tertiary series, backgrounds",
  },
  {
    name: "Chart 4 (Muted)",
    value: "var(--muted-foreground)",
    variable: "--chart-4",
    category: "chart",
    usage: "Quaternary series, low emphasis",
  },
  {
    name: "Chart 5 (Surface Variant)",
    value: "var(--brand-surface-hover)",
    variable: "--chart-5",
    category: "chart",
    usage: "Quinary series (quasi-invisible on dark bg – DEBT)",
  },
];

export const sidebarColors: ColorToken[] = [
  {
    name: "Sidebar",
    value: "var(--background)",
    variable: "--sidebar",
    category: "sidebar",
    usage: "Sidebar background",
  },
  {
    name: "Sidebar Foreground",
    value: "#FFFFFF",
    variable: "--sidebar-foreground",
    category: "sidebar",
    usage: "Sidebar text",
  },
  {
    name: "Sidebar Primary",
    value: "var(--brand-accent)",
    variable: "--sidebar-primary",
    category: "sidebar",
    usage: "Active menu item color",
  },
  {
    name: "Sidebar Primary Foreground",
    value: "var(--background)",
    variable: "--sidebar-primary-foreground",
    category: "sidebar",
    usage: "Text on active menu item",
  },
  {
    name: "Sidebar Accent",
    value: "emerald-500/10",
    variable: "--sidebar-accent",
    category: "sidebar",
    usage: "Active menu item background",
  },
  {
    name: "Sidebar Accent Foreground",
    value: "var(--brand-accent)",
    variable: "--sidebar-accent-foreground",
    category: "sidebar",
    usage: "Active menu item text",
  },
  {
    name: "Sidebar Border",
    value: "var(--border)",
    variable: "--sidebar-border",
    category: "sidebar",
    usage: "Sidebar dividers",
  },
  {
    name: "Sidebar Ring",
    value: "var(--brand-accent)",
    variable: "--sidebar-ring",
    category: "sidebar",
    usage: "Sidebar focus ring",
  },
];

export const typographyScale: TypographyToken[] = [
  {
    size: "10px",
    weight: "400, 500, 700",
    usage: "Form labels, badges (arbitrary)",
  },
  {
    size: "11px",
    weight: "400, 500, 700",
    usage: "Small UI text (arbitrary)",
  },
  {
    size: "text-xs",
    lineHeight: "1.25rem",
    weight: "400, 500, 700",
    usage: "Extra small (12px)",
  },
  {
    size: "text-sm",
    lineHeight: "1.5rem",
    weight: "400, 500, 700",
    usage: "Small (14px) – base of UI",
  },
  {
    size: "text-base",
    lineHeight: "1.5rem",
    weight: "400, 500, 700",
    usage: "Normal (16px)",
  },
  {
    size: "text-lg",
    lineHeight: "1.75rem",
    weight: "400, 500, 700",
    usage: "Large (18px)",
  },
  {
    size: "text-xl",
    lineHeight: "1.75rem",
    weight: "400, 500, 700",
    usage: "Extra large (20px)",
  },
  {
    size: "text-2xl",
    lineHeight: "2rem",
    weight: "400, 500, 700",
    usage: "2X Large (24px) – cards, headers",
  },
  {
    size: "text-3xl",
    lineHeight: "2.25rem",
    weight: "400, 500, 700",
    usage: "3X Large (30px)",
  },
];

export const fontFamilies = [
  {
    name: "Satoshi (Heading)",
    variable: "--font-satoshi",
    usage: "Headlines, emphasized text",
    weights: ["400", "500", "700"],
    source: "Fontshare (external link)",
  },
  {
    name: "Sans (Body)",
    variable: "--font-sans",
    usage: "Body text, default",
    weights: ["400", "500", "700"],
    source: "Satoshi fallback",
  },
  {
    name: "Geist Mono",
    variable: "--font-geist-mono",
    usage: "Code, monospace contexts",
    weights: ["400"],
    source: "next/font/google",
  },
];

export const radiusScale: RadiusToken[] = [
  {
    name: "sm",
    baseValue: "0.75rem",
    multiplier: 0.6,
    value: "0.45rem (9px)",
    usage: "Compact buttons, small elements",
  },
  {
    name: "md",
    baseValue: "0.75rem",
    multiplier: 0.8,
    value: "0.6rem (12px)",
    usage: "Medium elements",
  },
  {
    name: "lg",
    baseValue: "0.75rem",
    multiplier: 1,
    value: "0.75rem (12px)",
    usage: "Default radius – cards, dialogs, most components",
  },
  {
    name: "xl",
    baseValue: "0.75rem",
    multiplier: 1.4,
    value: "1.05rem (17px)",
    usage: "Larger rounded elements",
  },
  {
    name: "2xl",
    baseValue: "0.75rem",
    multiplier: 1.8,
    value: "1.35rem (22px)",
    usage: "Extra large corners",
  },
  {
    name: "3xl",
    baseValue: "0.75rem",
    multiplier: 2.2,
    value: "1.65rem (26px)",
    usage: "Very large rounded elements",
  },
  {
    name: "4xl",
    baseValue: "0.75rem",
    multiplier: 2.6,
    value: "1.95rem (31px)",
    usage: "Full/nearly full rounded",
  },
  {
    name: "full",
    baseValue: "9999px",
    multiplier: 1,
    value: "9999px",
    usage: "Pills, badges, full circles",
  },
];

export const spacingScale: SpacingToken[] = [
  { name: "0", value: "0", usage: "No space" },
  { name: "1", value: "0.25rem (4px)", usage: "Minimal gap" },
  { name: "1.5", value: "0.375rem (6px)", usage: "Extra tight spacing" },
  { name: "2", value: "0.5rem (8px)", usage: "Tight spacing (common)" },
  { name: "2.5", value: "0.625rem (10px)", usage: "Extra tight" },
  { name: "3", value: "0.75rem (12px)", usage: "Standard spacing" },
  { name: "4", value: "1rem (16px)", usage: "Standard spacing (very common) – gap-4, p-4" },
  { name: "5", value: "1.25rem (20px)", usage: "Medium spacing" },
  { name: "6", value: "1.5rem (24px)", usage: "Large spacing – page padding (p-6)" },
  { name: "7", value: "1.75rem (28px)", usage: "Extra large" },
  { name: "8", value: "2rem (32px)", usage: "Very large" },
  { name: "12", value: "3rem (48px)", usage: "Section spacing" },
  { name: "16", value: "4rem (64px)", usage: "Large section gap" },
];

export const componentHeights = [
  { name: "Icon XS", value: "h-4", px: "16px", usage: "Small icons" },
  { name: "Icon SM", value: "h-5", px: "20px", usage: "Medium icons" },
  { name: "Icon MD", value: "h-6", px: "24px", usage: "Default icon size" },
  { name: "Button XS", value: "h-6", px: "24px", usage: "Extra small button" },
  { name: "Button SM", value: "h-7", px: "28px", usage: "Small button" },
  { name: "Button Default", value: "h-8", px: "32px", usage: "Default button (most common)" },
  { name: "Button LG", value: "h-9", px: "36px", usage: "Large button" },
  { name: "Sidebar Item", value: "h-12", px: "48px", usage: "Header height" },
];
