"use client";

import {
  Briefcase,
  Building2,
  Code2,
  Laptop,
  Megaphone,
  PenTool,
  Rocket,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { ProjetType } from "@/lib/types";
import {
  COULEUR_PAR_DEFAUT,
  PROJET_COULEUR_LABELS,
  PROJET_COULEURS,
  couleurProjet,
  varCouleurProjet,
  type ProjetCouleur,
} from "@/lib/projet-couleur";
import { cn } from "@/lib/utils";

/** Icônes proposées pour un projet. Clé stockée en base (projets.icone). */
export const ICONES_PROJET: Record<string, { label: string; Icon: LucideIcon }> = {
  briefcase: { label: "Mallette", Icon: Briefcase },
  building: { label: "Bâtiment", Icon: Building2 },
  target: { label: "Cible", Icon: Target },
  code: { label: "Code", Icon: Code2 },
  laptop: { label: "Ordinateur", Icon: Laptop },
  rocket: { label: "Fusée", Icon: Rocket },
  megaphone: { label: "Communication", Icon: Megaphone },
  pen: { label: "Création", Icon: PenTool },
};

/** Icône utilisée quand le projet n'en a pas choisi une. */
export const ICONE_PAR_DEFAUT: Record<ProjetType, string> = {
  client: "briefcase",
  prospect: "target",
  interne: "building",
};

export function iconeProjet(projet: { icone?: string | null; type: ProjetType }): LucideIcon {
  const cle = projet.icone && ICONES_PROJET[projet.icone] ? projet.icone : ICONE_PAR_DEFAUT[projet.type];
  return ICONES_PROJET[cle].Icon;
}

/** Pastille colorée avec l'icône du projet. */
export function ProjetPastille({
  projet,
  taille = "md",
  className,
}: {
  projet: { couleur?: string | null; icone?: string | null; type: ProjetType };
  taille?: "sm" | "md";
  className?: string;
}) {
  const Icon = iconeProjet(projet);
  const dim = taille === "sm" ? "size-6" : "size-8";
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-lg", dim, className)}
      style={{ background: varCouleurProjet(projet) }}
      aria-hidden
    >
      <Icon className={cn("text-background", taille === "sm" ? "size-3.5" : "size-4")} strokeWidth={2.25} />
    </span>
  );
}

/** Choix de la couleur : une pastille par couleur, la couleur par défaut est indiquée. */
export function CouleurPicker({
  value,
  type,
  onChange,
}: {
  value: string | null;
  type: ProjetType;
  onChange: (couleur: ProjetCouleur | null) => void;
}) {
  const effective = couleurProjet({ couleur: value, type });
  const defaut = COULEUR_PAR_DEFAUT[type];
  const groupes: { titre: string; cles: readonly ProjetCouleur[] }[] = [
    { titre: "Externes", cles: PROJET_COULEURS.externes },
    { titre: "Internes", cles: PROJET_COULEURS.internes },
  ];
  return (
    <div className="space-y-3">
      {groupes.map((g) => (
        <div key={g.titre} className="space-y-1.5">
          <p className="text-xs text-muted-foreground">{g.titre}</p>
          <div className="flex flex-wrap gap-2">
            {g.cles.map((cle) => {
              const actif = effective === cle;
              return (
                <button
                  key={cle}
                  type="button"
                  onClick={() => onChange(cle === defaut ? null : cle)}
                  aria-label={PROJET_COULEUR_LABELS[cle]}
                  aria-pressed={actif}
                  title={PROJET_COULEUR_LABELS[cle]}
                  className={cn(
                    "size-10 rounded-full border-2 transition-transform hover:scale-105",
                    actif ? "border-foreground" : "border-transparent",
                  )}
                  style={{ background: `var(--project-${cle})` }}
                />
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        Couleur : {PROJET_COULEUR_LABELS[effective]}
        {value === null && " (par défaut pour ce type)"}
      </p>
    </div>
  );
}

/** Choix de l'icône, « Par défaut » quand rien n'est choisi. */
export function IconePicker({
  value,
  type,
  onChange,
}: {
  value: string | null;
  type: ProjetType;
  onChange: (icone: string | null) => void;
}) {
  const effective = value && ICONES_PROJET[value] ? value : ICONE_PAR_DEFAUT[type];
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(ICONES_PROJET).map(([cle, { label, Icon }]) => {
        const actif = effective === cle;
        return (
          <button
            key={cle}
            type="button"
            onClick={() => onChange(cle === ICONE_PAR_DEFAUT[type] ? null : cle)}
            aria-label={label}
            aria-pressed={actif}
            title={label}
            className={cn(
              "flex size-10 items-center justify-center rounded-lg border transition-colors",
              actif ? "border-foreground bg-secondary" : "border-border text-muted-foreground hover:bg-secondary",
            )}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
