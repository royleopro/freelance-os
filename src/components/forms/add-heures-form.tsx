"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ETIQUETTES, getEtiquette } from "@/lib/etiquettes";
import { syncSessionToNotion } from "@/lib/sync-notion";
import { DatePicker } from "@/components/date-picker";
import { DurationInput } from "@/components/duration-input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ProjetStatut, ProjetType } from "@/lib/types";

export interface ProjetOption {
  id: string;
  nom: string;
}

/** Projet proposé pour saisir des heures : type et statut nécessaires pour filtrer et grouper. */
export interface ProjetHeures extends ProjetOption {
  type: ProjetType;
  statut: ProjetStatut;
}

/** Projets où saisir des heures : en cours ou en prospection (même périmètre que le calendrier). */
function projetActif(p: ProjetHeures): boolean {
  return p.statut === "en_cours" || p.statut === "prospection";
}

/** Sections du menu : clients d'un côté, internes de l'autre, chacune triée par nom. */
function sectionsProjets(projets: ProjetHeures[]) {
  const trier = (liste: ProjetOption[]) => [...liste].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return [
    { label: "Clients", items: trier(projets.filter((p) => p.type !== "interne")) },
    { label: "Internes", items: trier(projets.filter((p) => p.type === "interne")) },
  ].filter((s) => s.items.length > 0);
}

export interface SessionEditable {
  id: string;
  projet_id: string;
  date: string;
  duree: number;
  etiquette: string;
  facturable: boolean;
}

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Formulaire « Ajouter des heures » / « Modifier une session » — partagé (Dashboard, Heures, Projets).
 * Durée saisie en heures + minutes, enregistrée en heures décimales (sessions_heures.duree).
 * Ajout : la session est aussi envoyée à la synchro Notion (comportement existant).
 */
export function AddHeuresForm({
  projets,
  defaultProjetId,
  session,
  onSaved,
  onDelete,
  className,
}: {
  projets: ProjetHeures[];
  defaultProjetId?: string;
  session?: SessionEditable | null;
  onSaved: () => void;
  onDelete?: () => void;
  className?: string;
}) {
  const [projetId, setProjetId] = useState(session?.projet_id ?? defaultProjetId ?? "");
  // Projets actifs seulement ; on garde aussi le projet de la session (modification) et le projet d'origine (fiche)
  const projetsChoisissables = projets.filter((p) => projetActif(p) || p.id === session?.projet_id || p.id === defaultProjetId);
  const sections = sectionsProjets(projetsChoisissables);
  const [date, setDate] = useState(session?.date ?? todayIso());
  const [minutes, setMinutes] = useState<number | null>(session ? Math.round(session.duree * 60) : null);
  const [etiquette, setEtiquette] = useState<string>(session?.etiquette ?? "projet");
  const [facturable, setFacturable] = useState(session?.facturable ?? true);
  const [saving, setSaving] = useState(false);
  // Un projet interne n'est jamais facturable : case décochée et désactivée
  const estInterne = projets.find((p) => p.id === projetId)?.type === "interne";
  const facturableEffectif = !estInterne && facturable;

  const canSubmit = Boolean(projetId && date && minutes && minutes > 0) && !saving;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || minutes === null) return;
    setSaving(true);
    const supabase = createClient();
    const payload = {
      projet_id: projetId,
      date,
      duree: minutes / 60,
      etiquette,
      facturable: facturableEffectif,
    };
    const { error } = session
      ? await supabase.from("sessions_heures").update(payload).eq("id", session.id)
      : await supabase.from("sessions_heures").insert(payload);
    setSaving(false);
    if (error) {
      toast.error("Erreur", { description: session ? "Impossible de modifier la session." : "Impossible d'ajouter la session." });
      return;
    }
    if (session) {
      toast.success("Session modifiée");
    } else {
      toast.success("Session ajoutée");
      const projet = projets.find((p) => p.id === projetId);
      syncSessionToNotion({
        title: `${projet?.nom ?? "Session"} — ${etiquette}`,
        projet_nom: projet?.nom ?? "",
        date,
        duree: minutes / 60,
        etiquette,
        facturable,
      });
      setMinutes(null);
    }
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="heures-projet">Projet</Label>
        <Select value={projetId} items={projetsChoisissables.map((p) => ({ value: p.id, label: p.nom }))} onValueChange={(v) => setProjetId(v ?? "")}>
          <SelectTrigger id="heures-projet" className="w-full">
            <SelectValue placeholder="Choisir un projet" />
          </SelectTrigger>
          <SelectContent>
            {sections.map((s) => (
              <SelectGroup key={s.label}>
                <SelectLabel>{s.label}</SelectLabel>
                {s.items.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nom}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="heures-date">Date</Label>
        <DatePicker id="heures-date" value={date} onChange={setDate} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="heures-duree">Durée</Label>
        <DurationInput id="heures-duree" value={minutes} onChange={setMinutes} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="heures-etiquette">Étiquette</Label>
        <Select value={etiquette} items={ETIQUETTES.map((key) => ({ value: key, label: getEtiquette(key).label }))} onValueChange={(v) => setEtiquette(v ?? "projet")}>
          <SelectTrigger id="heures-etiquette" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ETIQUETTES.map((key) => (
              <SelectItem key={key} value={key}>
                {getEtiquette(key).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <label className={cn("flex h-10 items-center gap-3 text-sm", estInterne && "text-muted-foreground")}>
        <input
          type="checkbox"
          checked={facturableEffectif}
          disabled={estInterne}
          onChange={(e) => setFacturable(e.target.checked)}
          className="size-4 accent-primary disabled:opacity-50"
        />
        Facturable
        {estInterne && <span className="text-xs">Projet interne : jamais facturable</span>}
      </label>

      <div className="sticky bottom-0 -mx-6 -mb-6 mt-2 flex items-center justify-between gap-2 border-t border-border bg-card px-6 py-4 max-desk:-mx-4 max-desk:-mb-6 max-desk:px-4">
        {session && onDelete ? (
          <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDelete}>
            Supprimer
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={!canSubmit}>
          {saving ? "Enregistrement…" : session ? "Enregistrer" : "Ajouter les heures"}
        </Button>
      </div>
    </form>
  );
}
