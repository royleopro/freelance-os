import type { ProjetType } from "@/lib/types";

/**
 * Palette des projets. Les clés sont stockées en base (projets.couleur) ;
 * les valeurs de couleur vivent dans src/app/globals.css (--project-<clé>).
 * Ne jamais utiliser ces couleurs pour représenter un état.
 */
export const PROJET_COULEURS = {
  externes: ["rose", "corail", "citron", "turquoise", "cyan", "fuchsia"],
  internes: ["ardoise", "sauge", "sable", "taupe"],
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
