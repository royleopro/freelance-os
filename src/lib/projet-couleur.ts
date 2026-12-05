import type { ProjetType } from "@/lib/types";

/**
 * Palette des projets. Les clés sont stockées en base (projets.couleur) ;
 * les valeurs de couleur vivent dans src/app/globals.css (--project-<clé>).
 * Ne jamais utiliser ces couleurs pour représenter un état.
 */
export const PROJET_COULEURS = {
  // Ordre d'affichage : externes par teinte (chaud → froid → violet), internes par famille (froids, terre, verts, prune)
  externes: ["rose", "corail", "peche", "ocre", "citron", "vert", "emeraude", "turquoise", "cyan", "bleu", "indigo", "lilas", "magenta", "fuchsia"],
  internes: ["ardoise", "brume", "sable", "taupe", "moutarde", "sauge", "olive", "prune"],
} as const;

export type ProjetCouleur = (typeof PROJET_COULEURS)[keyof typeof PROJET_COULEURS][number];

export const PROJET_COULEUR_LABELS: Record<ProjetCouleur, string> = {
  rose: "Rose",
  corail: "Corail",
  citron: "Citron",
  turquoise: "Turquoise",
  cyan: "Cyan",
  fuchsia: "Fuchsia",
  ardoise: "Ardoise",
  sauge: "Sauge",
  sable: "Sable",
  taupe: "Taupe",
  indigo: "Indigo",
  bleu: "Bleu",
  lilas: "Lilas",
  magenta: "Magenta",
  peche: "Pêche",
  ocre: "Ocre",
  vert: "Vert",
  emeraude: "Émeraude",
  brume: "Brume",
  moutarde: "Moutarde",
  prune: "Prune",
  olive: "Olive",
};

/** Couleur utilisée quand le projet n'en a pas choisi une. */
export const COULEUR_PAR_DEFAUT: Record<ProjetType, ProjetCouleur> = {
  client: "cyan",
  prospect: "corail",
  interne: "ardoise",
};

const TOUTES_LES_COULEURS: readonly string[] = [...PROJET_COULEURS.externes, ...PROJET_COULEURS.internes];

export function isProjetCouleur(valeur: string | null | undefined): valeur is ProjetCouleur {
  return !!valeur && TOUTES_LES_COULEURS.includes(valeur);
}

/** Clé effective : la couleur choisie, sinon celle du type. */
export function couleurProjet(projet: { couleur?: string | null; type: ProjetType }): ProjetCouleur {
  return isProjetCouleur(projet.couleur) ? projet.couleur : COULEUR_PAR_DEFAUT[projet.type];
}

/** Valeur CSS à mettre dans style={{ color / background }}. */
export function varCouleurProjet(projet: { couleur?: string | null; type: ProjetType }): string {
  return `var(--project-${couleurProjet(projet)})`;
}
