"use client";

import { Building2, Laptop } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Creneau, Lieu } from "@/lib/calendrier";

/** Couleur d'un projet : token chart-N, attribué par ordre dans la liste des projets. */
const COULEURS = [
  "border-l-chart-1 bg-chart-1/15",
  "border-l-chart-2 bg-chart-2/15",
  "border-l-chart-3 bg-chart-3/15",
  "border-l-chart-4 bg-chart-4/15",
  "border-l-chart-5 bg-chart-5/15",
] as const;

export function couleurProjet(index: number): string {
  return COULEURS[index % COULEURS.length];
}

export function IconeLieu({ lieu, className }: { lieu: Lieu; className?: string }) {
  const Icone = lieu === "presentiel" ? Building2 : Laptop;
  return <Icone className={cn("size-3 shrink-0", className)} aria-hidden />;
}

export function libelleLieu(lieu: Lieu) {
  return lieu === "presentiel" ? "Présentiel" : "À distance";
}

interface CreneauBandeProps {
  creneau: Creneau;
  lieu: Lieu;
  projet: string;
  couleur: string;
  note?: string;
  compact?: boolean;
  onClick?: () => void;
}

/**
 * Une bande = un créneau d'un projet. Journée pleine, matin en haut, après-midi en bas.
 * Sans libellé AM/PM : la position suffit.
 */
export function CreneauBande({ creneau, lieu, projet, couleur, note, compact, onClick }: CreneauBandeProps) {
  const contenu = (
    <>
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate font-medium">{projet}</span>
        <IconeLieu lieu={lieu} className="text-muted-foreground" />
      </span>
      {!compact && note && <span className="truncate text-xs text-muted-foreground">{note}</span>}
    </>
  );
  const classes = cn(
    "flex w-full min-w-0 flex-col gap-0.5 rounded-md border-l-2 px-2 py-1 text-left text-xs",
    couleur,
    creneau === "jour" && "h-full",
    creneau === "matin" && "self-start",
    creneau === "apres_midi" && "self-end",
    onClick && "cursor-pointer hover:brightness-110"
  );
  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick} aria-label={`${projet}, ${libelleLieu(lieu)}`}>
        {contenu}
      </button>
    );
  }
  return <div className={classes}>{contenu}</div>;
}

/** Bande « Congés » ou « Indisponible » : hachures, sans motif affiché en vue client. */
export function CongeBande({ type, libelle, compact }: { type: "conges" | "indisponible"; libelle?: string; compact?: boolean }) {
  return (
    <div
      className="flex w-full min-w-0 items-center rounded-md px-2 py-1 text-xs text-muted-foreground"
      style={{ backgroundImage: "repeating-linear-gradient(135deg, var(--border) 0 6px, transparent 6px 12px)" }}
    >
      <span className="truncate">
        {type === "conges" ? "Congés" : "Indisponible"}
        {!compact && libelle ? ` · ${libelle}` : ""}
      </span>
    </div>
  );
}
