"use client";

import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { Building2, Laptop } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Conge, Creneau, JourCalendrier, Lieu } from "@/lib/calendrier";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** Couleur de repli quand un projet n'est pas connu de la liste. */
export const COULEUR_INCONNUE = "var(--muted-foreground)";

/** Couleur d'un projet, par id : la couleur réelle du projet (var(--project-*)). */
export function couleurDe(couleurs: Map<string, string>, projetId: string): string {
  return couleurs.get(projetId) ?? COULEUR_INCONNUE;
}

/** Plage d'un projet : bord gauche et fond à la couleur du projet. */
export function styleProjet(couleur: string): CSSProperties {
  return { borderLeftColor: couleur, backgroundColor: `color-mix(in oklab, ${couleur} 15%, transparent)` };
}

/** Case pleine d'un projet (vue trimestre, bandeau). */
export function styleTeinteProjet(couleur: string): CSSProperties {
  return { backgroundColor: `color-mix(in oklab, ${couleur} 55%, transparent)` };
}

export function IconeLieu({ lieu, className }: { lieu: Lieu; className?: string }) {
  const Icone = lieu === "presentiel" ? Building2 : Laptop;
  return <Icone className={cn("size-3 shrink-0", className)} aria-hidden />;
}

export function libelleLieu(lieu: Lieu) {
  return lieu === "presentiel" ? "Présentiel" : "À distance";
}

export function libelleCreneauLong(c: Creneau) {
  return c === "jour" ? "Journée" : c === "matin" ? "Matin" : "Après-midi";
}

/**
 * Infobulle de détail, au survol. L'élément déclencheur est une vraie boîte (sinon l'infobulle
 * se place en haut à gauche de la page). `className` permet de l'étirer dans la mise en page parente.
 */
export function InfoBulle({ contenu, children, className }: { contenu: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<div className={cn("flex min-w-0 w-full flex-col", className)}>{children}</div>} />
      <TooltipContent side="top" className="max-w-xs whitespace-normal">
        {contenu}
      </TooltipContent>
    </Tooltip>
  );
}

/** Un événement Google, pour l'infobulle : heure (ou journée entière) et titre. */
export interface EvenementAffiche {
  id: string;
  date: string;
  heure: string | null;
  titre: string;
}

/** Limite entre matin et après-midi pour classer les événements Google (heure de Paris). */
const MIDI = "13:00";

/**
 * Détail d'une journée, ou d'une moitié (AM / PM) : réservations de la portée, puis événements Google de la portée.
 * Les événements sur la journée entière apparaissent dans les deux moitiés. Informatif : rien n'est bloqué ici.
 */
export function DetailJour({
  date,
  entrees,
  evenements,
  nomProjet,
  moitie,
}: {
  date: string;
  entrees: JourCalendrier[];
  evenements: EvenementAffiche[];
  nomProjet: (id: string) => string;
  moitie?: "AM" | "PM";
}) {
  const reservations = entrees.filter((e) =>
    !moitie || e.creneau === "jour" || (moitie === "AM" ? e.creneau === "matin" : e.creneau === "apres_midi")
  );
  const evts = evenements.filter((e) =>
    !moitie || e.heure === null || (moitie === "AM" ? e.heure < MIDI : e.heure >= MIDI)
  );
  const titre = new Date(date + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const rien = reservations.length === 0 && evts.length === 0;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-medium capitalize">
        {titre}
        {moitie ? ` · ${moitie === "AM" ? "matin" : "après-midi"}` : ""}
      </span>
      {rien && <span className="opacity-80">Libre</span>}
      {reservations.map((e) => (
        <span key={e.id} className="flex flex-col">
          <span>
            <span className="font-medium">{nomProjet(e.projet_id)}</span> · {libelleCreneauLong(e.creneau)} · {libelleLieu(e.lieu)}
          </span>
          {e.note && <span className="opacity-80">{e.note}</span>}
        </span>
      ))}
      {reservations.length > 0 && <span className="opacity-60">Cliquer pour modifier</span>}
      {evts.length > 0 && (
        <span className="flex flex-col gap-0.5 border-t border-background/20 pt-1.5">
          <span className="opacity-70">Événements Google · informatif</span>
          {evts.map((e) => (
            <span key={e.id}>{e.heure ? `${e.heure} · ` : "Journée · "}{e.titre}</span>
          ))}
        </span>
      )}
    </div>
  );
}

/** Détail d'un congé ou d'une indisponibilité (vue propre au freelance). */
export function DetailConge({ conge }: { conge: Conge }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-medium">{conge.type === "conges" ? "Congés" : "Indisponible"}</span>
      <span>{conge.date_debut === conge.date_fin ? conge.date_debut : `${conge.date_debut} → ${conge.date_fin}`}</span>
      {conge.libelle && <span className="opacity-80">{conge.libelle}</span>}
      <span className="opacity-60">Cliquer pour modifier</span>
    </div>
  );
}

interface CreneauBandeProps {
  creneau: Creneau;
  lieu: Lieu;
  projet: string;
  couleur: string;
  note?: string;
  compact?: boolean;
  /** Reçoit l'événement pour pouvoir arrêter la propagation au jour parent. */
  onClick?: (ev: MouseEvent<HTMLButtonElement>) => void;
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
  const style = styleProjet(couleur);
  const classes = cn(
    "flex w-full min-w-0 flex-col gap-0.5 rounded-md border-l-2 px-2 py-1 text-left text-xs",
    creneau === "jour" && "h-full",
    creneau === "matin" && "self-start",
    creneau === "apres_midi" && "self-end",
    onClick && "cursor-pointer hover:brightness-110"
  );
  if (onClick) {
    return (
      <button type="button" className={classes} style={style} onClick={onClick} aria-label={`${projet}, ${libelleCreneauLong(creneau)}, ${libelleLieu(lieu)}`}>
        {contenu}
      </button>
    );
  }
  return <div className={classes} style={style}>{contenu}</div>;
}

/** Bande « Congés » ou « Indisponible » : hachures, sans motif affiché en vue client. */
export function CongeBande({
  type,
  libelle,
  compact,
  onClick,
}: {
  type: "conges" | "indisponible";
  libelle?: string;
  compact?: boolean;
  onClick?: (ev: MouseEvent<HTMLButtonElement>) => void;
}) {
  const classes = cn(
    "flex w-full min-w-0 items-center rounded-md px-2 py-1 text-left text-xs text-muted-foreground",
    onClick && "cursor-pointer hover:brightness-110"
  );
  const style = { backgroundImage: "repeating-linear-gradient(135deg, var(--border) 0 6px, transparent 6px 12px)" };
  const contenu = (
    <span className="truncate">
      {type === "conges" ? "Congés" : "Indisponible"}
      {!compact && libelle ? ` · ${libelle}` : ""}
    </span>
  );
  if (onClick) {
    return (
      <button type="button" className={classes} style={style} onClick={onClick} aria-label={`${type === "conges" ? "Congés" : "Indisponible"}, modifier`}>
        {contenu}
      </button>
    );
  }
  return (
    <div className={classes} style={style}>
      {contenu}
    </div>
  );
}



/**
 * Plages de la journée, en vue mois et semaine. La case est coupée en deux : matin en haut, après-midi en bas.
 * Une demi-journée réservée occupe SA moitié (le nom du projet est écrit dessus) ; la moitié libre reste
 * visible en gris discret. Une journée entière, ou un matin et un après-midi du même projet, forment un seul bloc.
 * Survol : détail. Clic : modifier la réservation.
 */
export function DemiJournees({
  date,
  entrees,
  evenements,
  nomProjet,
  couleursProjet,
  weekend,
  onEditer,
}: {
  date: string;
  entrees: JourCalendrier[];
  evenements: EvenementAffiche[];
  nomProjet: (id: string) => string;
  couleursProjet: Map<string, string>;
  weekend: boolean;
  onEditer?: (entree: JourCalendrier) => void;
}) {
  if (weekend && entrees.length === 0) return null;
  const jourComplet = entrees.find((e) => e.creneau === "jour");
  const matin = jourComplet ?? entrees.find((e) => e.creneau === "matin");
  const apres = jourComplet ?? entrees.find((e) => e.creneau === "apres_midi");

  const bloc = (entree: JourCalendrier | undefined, moitie: "AM" | "PM" | undefined) => {
    if (!entree) {
      return <span className="block min-h-2 w-full flex-1 rounded-sm bg-secondary/50" aria-hidden />;
    }
    return (
      <InfoBulle
        className="min-h-2 flex-1"
        contenu={<DetailJour date={date} entrees={entrees} evenements={evenements} nomProjet={nomProjet} moitie={moitie} />}
      >
        {(() => {
          const classes = cn(
            "flex h-full min-h-2 w-full flex-1 items-center rounded-sm border-l-2 px-1.5 text-left text-[11px]",
            onEditer && "hover:brightness-110"
          );
          const style = styleProjet(couleurDe(couleursProjet, entree.projet_id));
          const contenu = <span className="truncate font-medium">{nomProjet(entree.projet_id)}</span>;
          // Lecture seule (carte du dashboard) : pas de bouton ; sinon clic = modifier.
          return onEditer ? (
            <button
              type="button"
              onClick={(ev) => { ev.stopPropagation(); onEditer(entree); }}
              className={classes}
              style={style}
              aria-label={`${nomProjet(entree.projet_id)}, ${libelleCreneauLong(entree.creneau)}`}
            >
              {contenu}
            </button>
          ) : (
            <div className={classes} style={style}>{contenu}</div>
          );
        })()}
      </InfoBulle>
    );
  };

  // Journée entière, ou matin + après-midi du même projet : un seul bloc sur toute la case.
  if (jourComplet || (matin && apres && matin.projet_id === apres.projet_id)) {
    const entree = (jourComplet ?? matin)!;
    return <div className="flex min-h-6 flex-1 flex-col">{bloc(entree, undefined)}</div>;
  }
  return (
    <div className="flex min-h-6 flex-1 flex-col gap-0.5">
      {bloc(matin, "AM")}
      {bloc(apres, "PM")}
    </div>
  );
}
