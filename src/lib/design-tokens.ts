/**
 * Design Tokens - Source de vérité unique
 * Utilisé par le code, CSS variables, et Figma (via Code Connect)
 * 
 * Sync: tokens.ts (styleguide) ← → design-tokens.ts (code) ↔ Figma Variables
 */

export const tokens = {
  colors: {
    semantic: {
      primary: "#0ACF83",
      primaryForeground: "#0A0A0A",
      destructive: "#ef4444",
      destructiveForeground: "#FFFFFF",
      border: "rgba(255,255,255,0.06)",
      input: "rgba(255,255,255,0.08)",
      ring: "#0ACF83",
      card: "#1A1A1A",
      muted: "#767676",
    },
    brand: {
      accent: "#0ACF83",
      accentHover: "#08b872",
      muted: "#767676",
      surface: "#1A1A1A",
      bg: "#0A0A0A",
    },
    status: {
      success: {
        light: "rgba(16,185,129,0.2)",     // emerald-500/20
        dark: "#10b981",                    // emerald-400
        border: "rgba(16,185,129,0.3)",    // emerald-500/30
      },
      error: {
        light: "rgba(239,68,68,0.2)",      // red-500/20
        dark: "#f87171",                    // red-400
        border: "rgba(239,68,68,0.3)",     // red-500/30
      },
      warning: {
        light: "rgba(217,119,6,0.2)",      // amber-500/20
        dark: "#fbbf24",                    // amber-400
        border: "rgba(217,119,6,0.3)",     // amber-500/30
      },
      info: {
        light: "rgba(59,130,246,0.2)",     // blue-500/20
        dark: "#60a5fa",                    // blue-400
        border: "rgba(59,130,246,0.3)",    // blue-500/30
      },
    },
  },
  typography: {
    fonts: {
      satoshi: "Satoshi",
      mono: "Geist Mono",
    },
    sizes: {
      xs: 12,
      sm: 14,
      base: 16,
      lg: 18,
      xl: 20,
      "2xl": 24,
    },
    lineHeights: {
      xs: 1.25,
      sm: 1.5,
      base: 1.5,
      lg: 1.75,
      "2xl": 2,
    },
    weights: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  // Spacing & Radius rest en Tailwind/CSS pour simplicité
  // Mais on peut les exposer ici si utile pour le code
  spacing: {
    0: "0",
    1: "0.25rem",
    2: "0.5rem",
    3: "0.75rem",
    4: "1rem",
    6: "1.5rem",
    8: "2rem",
    12: "3rem",
  },
  radius: {
    sm: "0.45rem",
    md: "0.6rem",
    lg: "0.75rem",
    xl: "1.05rem",
    "2xl": "1.35rem",
    full: "9999px",
  },
} as const;

// ============ UTILITAIRES ============

/**
 * Obtenir une couleur de status
 * @example getStatusColor("success") → { light, dark, border }
 */
export function getStatusColor(status: keyof typeof tokens.colors.status) {
  return tokens.colors.status[status];
}

/**
 * Obtenir une classe Tailwind pour un status
 * @example getStatusClass("error") → "status-error"
 */
export function getStatusClass(status: keyof typeof tokens.colors.status) {
  return `status-${status}`;
}

/**
 * Couleurs sémantiques courantes
 */
export const semanticColors = {
  primary: tokens.colors.semantic.primary,
  destructive: tokens.colors.semantic.destructive,
  success: tokens.colors.status.success.dark,
  warning: tokens.colors.status.warning.dark,
  error: tokens.colors.status.error.dark,
  info: tokens.colors.status.info.dark,
} as const;

/**
 * Export TypeScript type pour utilisation strict
 */
export type Tokens = typeof tokens;
export type StatusType = keyof typeof tokens.colors.status;
export type SemanticColorKey = keyof typeof tokens.colors.semantic;

// ============ FIGMA CODE CONNECT METADATA ============
/**
 * Métadonnées pour Code Connect
 * Permet à Figma de lier directement aux variables du code
 */
export const figmaMetadata = {
  colors: {
    primary: { figmaVariable: "Colors - Semantic/Semantic/Primary" },
    destructive: { figmaVariable: "Colors - Semantic/Semantic/Destructive" },
    successLight: { figmaVariable: "Colors - Semantic/Status/Success Light" },
    errorLight: { figmaVariable: "Colors - Semantic/Status/Error Light" },
  },
};

export default tokens;
