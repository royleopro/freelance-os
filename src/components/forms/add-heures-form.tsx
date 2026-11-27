"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ETIQUETTES, getEtiquette } from "@/lib/etiquettes";
import { DatePicker } from "@/components/date-picker";
import { DurationInput } from "@/components/duration-input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface ProjetOption {
  id: string;
  nom: string;
}

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Formulaire « Ajouter des heures » — partagé (Dashboard, Heures, Projets).
 * Durée saisie en heures + minutes, enregistrée en heures décimales (sessions_heures.duree).
 */
export function AddHeuresForm({
  projets,
  defaultProjetId,
  onSaved,
  className,
}: {
  projets: ProjetOption[];
  defaultProjetId?: string;
  onSaved: () => void;
  className?: string;
}) {
  const [projetId, setProjetId] = useState(defaultProjetId ?? "");
  const [date, setDate] = useState(todayIso());
  const [minutes, setMinutes] = useState<number | null>(null);
  const [etiquette, setEtiquette] = useState<string>("projet");
  const [facturable, setFacturable] = useState(true);
  const [saving, setSaving] = useState(false);

  const canSubmit = Boolean(projetId && date && minutes && minutes > 0) && !saving;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || minutes === null) return;
    setSaving(true);
    const { error } = await createClient().from("sessions_heures").insert({
      projet_id: projetId,
      date,
      duree: minutes / 60,
      etiquette,
      facturable,
    });
    setSaving(false);
    if (error) {
      toast.error("Erreur", { description: "Impossible d'ajouter la session." });
      return;
    }
    toast.success("Session ajoutée");
    setMinutes(null);
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="heures-projet">Projet</Label>
        <Select value={projetId} items={projets.map((p) => ({ value: p.id, label: p.nom }))} onValueChange={(v) => setProjetId(v ?? "")}>
          <SelectTrigger id="heures-projet" className="w-full">
            <SelectValue placeholder="Choisir un projet" />
          </SelectTrigger>
          <SelectContent>
            {projets.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.nom}
              </SelectItem>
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

      <label className="flex h-10 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={facturable}
          onChange={(e) => setFacturable(e.target.checked)}
          className="size-4 accent-primary"
        />
        Facturable
      </label>

      <div className="flex justify-end">
        <Button type="submit" disabled={!canSubmit}>
          {saving ? "Enregistrement…" : "Ajouter les heures"}
        </Button>
      </div>
    </form>
  );
}
