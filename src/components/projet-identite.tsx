"use client";

import { useState } from "react";
import {
  Briefcase,
  Building2,
  ChevronDown,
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

/** Clé d'icône effective : celle choisie, sinon celle du type. */
export function cleIconeProjet(projet: { icone?: string | null; type: ProjetType }): string {
  return projet.icone && ICONES_PROJET[projet.icone] ? projet.icone : ICONE_PAR_DEFAUT[projet.type];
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
  const { Icon } = ICONES_PROJET[cleIconeProjet(projet)];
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

/**
 * Choix replié par défaut : une ligne avec la valeur, un clic ouvre le panneau,
 * un clic sur une valeur la choisit et referme.
 */
function ChoixReplie({
  libelle,
  apercu,
  ouvert,
  onToggle,
  children,
}: {
  libelle: string;
  apercu: React.ReactNode;
  ouvert: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{libelle}</span>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={ouvert}
        className={cn(
          "flex h-10 w-full items-center gap-3 rounded-lg border bg-transparent px-3 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          ouvert ? "border-muted-foreground" : "border-input hover:border-muted-foreground",
        )}
      >
        {apercu}
        <ChevronDown
          className={cn("ml-auto size-4 text-muted-foreground transition-transform", ouvert && "rotate-180")}
          aria-hidden
        />
      </button>
      {ouvert && (
        <div className="rounded-xl border bg-popover p-3 shadow-md">{children}</div>
      )}
    </div>
  );
}

/** Couleur : palette selon le type (vives pour client/prospect, sourdes pour interne). */
export function CouleurChoix({
  value,
  type,
  onChange,
}: {
  value: string | null;
  type: ProjetType;
  onChange: (couleur: ProjetCouleur | null) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const effective = couleurProjet({ couleur: value, type });
  const defaut = COULEUR_PAR_DEFAUT[type];
  const palette = type === "interne" ? PROJET_COULEURS.internes : PROJET_COULEURS.externes;

  return (
    <ChoixReplie
      libelle="Couleur"
      ouvert={ouvert}
      onToggle={() => setOuvert((o) => !o)}
      apercu={
        <>
          <span className="size-4 shrink-0 rounded-full" style={{ background: `var(--project-${effective})` }} aria-hidden />
          <span>{PROJET_COULEUR_LABELS[effective]}</span>
        </>
      }
    >
      <div className="flex flex-wrap gap-2.5">
        {palette.map((cle) => {
          const actif = effective === cle;
          return (
            <button
              key={cle}
              type="button"
              aria-label={PROJET_COULEUR_LABELS[cle]}
              aria-pressed={actif}
              title={PROJET_COULEUR_LABELS[cle]}
              onClick={() => {
                onChange(cle === defaut ? null : cle);
                setOuvert(false);
              }}
              className={cn(
                "size-9 rounded-full transition-transform hover:scale-105 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                actif && "ring-2 ring-foreground ring-offset-2 ring-offset-popover",
              )}
              style={{ background: `var(--project-${cle})` }}
            />
          );
        })}
      </div>
    </ChoixReplie>
  );
}

/** Icône : grille de 4 colonnes, icône du type par défaut. */
export function IconeChoix({
  value,
  type,
  onChange,
}: {
  value: string | null;
  type: ProjetType;
  onChange: (icone: string | null) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const effective = cleIconeProjet({ icone: value, type });
  const defaut = ICONE_PAR_DEFAUT[type];
  const { label, Icon: IconeEffective } = ICONES_PROJET[effective];

  return (
    <ChoixReplie
      libelle="Icône"
      ouvert={ouvert}
      onToggle={() => setOuvert((o) => !o)}
      apercu={
        <>
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary">
            <IconeEffective className="size-3.5" />
          </span>
          <span>{label}</span>
        </>
      }
    >
      <div className="grid grid-cols-4 gap-1.5">
        {Object.entries(ICONES_PROJET).map(([cle, { label: libelle, Icon }]) => {
          const actif = effective === cle;
          return (
            <button
              key={cle}
              type="button"
              aria-label={libelle}
              aria-pressed={actif}
              title={libelle}
              onClick={() => {
                onChange(cle === defaut ? null : cle);
                setOuvert(false);
              }}
              className={cn(
                "flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                actif && "bg-secondary text-foreground ring-1 ring-foreground",
              )}
            >
              <Icon className="size-4" />
            </button>
          );
        })}
      </div>
    </ChoixReplie>
  );
}
