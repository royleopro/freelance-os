"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/date-picker";
import { Segmented } from "@/components/segmented";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createClient } from "@/lib/supabase/client";
import { formatJours, plageDates, estWeekend, type Conge, type JourCalendrier, type TypeConge } from "@/lib/calendrier";

const TYPES: { value: TypeConge; label: string }[] = [
  { value: "conges", label: "Congés" },
  { value: "indisponible", label: "Indisponible" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Période à modifier, ouverte depuis le dialogue d'un jour en congé. Absent = ajout. */
  congeInitial?: Conge | null;
  dateDefaut?: string;
  onSaved: () => void;
}

export function CongesPanel({ open, onOpenChange, congeInitial, dateDefaut, onSaved }: Props) {
  // Le parent remonte ce composant à chaque ouverture (clé) : l'état initial se calcule ici, sans effet.
  const dateInitiale = dateDefaut ?? new Date().toISOString().slice(0, 10);
  const enEdition = !!congeInitial;
  const [type, setType] = useState<TypeConge>(congeInitial?.type ?? "conges");
  const [debut, setDebut] = useState(congeInitial?.date_debut ?? dateInitiale);
  const [fin, setFin] = useState(congeInitial?.date_fin ?? dateInitiale);
  const [libelle, setLibelle] = useState(congeInitial?.libelle ?? "");
  const [saving, setSaving] = useState(false);
  const [confirmerSuppression, setConfirmerSuppression] = useState(false);
  const [planifies, setPlanifies] = useState<JourCalendrier[]>([]);

  const plageValide = !!debut && !!fin && fin >= debut;
  const nbPlanifiesJours = new Set(planifies.map((e) => e.date)).size;
  const nbOuvres = plageValide ? plageDates(debut, fin).filter((d) => !estWeekend(d)).length : 0;

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!plageValide) return;
    setSaving(true);
    // Relu en base : la plage peut dépasser celle affichée dans le calendrier.
    const supabase = createClient();
    const { data, error: errLecture } = await supabase.from("calendrier_jours").select("*").gte("date", debut).lte("date", fin);
    if (errLecture) {
      setSaving(false);
      return toast.error("Impossible de vérifier le calendrier.");
    }
    const trouves = (data as JourCalendrier[]) ?? [];
    setPlanifies(trouves);
    if (trouves.length > 0) {
      setSaving(false);
      const n = new Set(trouves.map((t) => t.date)).size;
      return toast.error(`${n} jour${n > 1 ? "s" : ""} déjà planifié${n > 1 ? "s" : ""} sur cette période. Déplace-les ou supprime-les d'abord.`);
    }

    const valeurs = { type, date_debut: debut, date_fin: fin, libelle: libelle.trim() };
    const { error } = congeInitial
      ? await supabase.from("calendrier_conges").update(valeurs).eq("id", congeInitial.id)
      : await supabase.from("calendrier_conges").insert(valeurs);
    setSaving(false);
    if (error) return toast.error(enEdition ? "Impossible de modifier cette période." : "Impossible d'enregistrer ces congés.");
    toast.success(`${enEdition ? "Période modifiée" : type === "conges" ? "Congés ajoutés" : "Indisponibilité ajoutée"} · ${formatJours(nbOuvres)} ouvré${nbOuvres > 1 ? "s" : ""}`);
    onOpenChange(false);
    onSaved();
  }

  async function supprimer() {
    if (!congeInitial) return;
    const supabase = createClient();
    const { error } = await supabase.from("calendrier_conges").delete().eq("id", congeInitial.id);
    if (error) return toast.error("Impossible de supprimer cette période.");
    toast.success("Période supprimée");
    onOpenChange(false);
    onSaved();
  }

  return (
    <>
      <SidePanel
        open={open}
        onOpenChange={onOpenChange}
        title={enEdition ? "Modifier la période" : "Ajouter des congés"}
        description="Indisponibilité du freelance. Jamais montrée aux clients."
        footer={
          <>
            {enEdition && (
              <Button type="button" variant="destructive" onClick={() => setConfirmerSuppression(true)} className="mr-auto">
                Supprimer
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit" form="form-conges" disabled={saving || !plageValide}>
              {saving ? "Enregistrement…" : enEdition ? "Enregistrer" : "Ajouter"}
            </Button>
          </>
        }
      >
        <form id="form-conges" onSubmit={enregistrer} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Type *</Label>
            <Segmented label="Type" value={type} onChange={setType} options={TYPES} fill />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="conge-debut">Du *</Label>
              <DatePicker id="conge-debut" value={debut} onChange={(v) => { setDebut(v); if (fin < v) setFin(v); }} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="conge-fin">Au *</Label>
              <DatePicker id="conge-fin" value={fin} onChange={setFin} min={debut} invalid={!plageValide} />
            </div>
          </div>
          {plageValide && (
            <p className="text-xs text-muted-foreground">{formatJours(nbOuvres)} ouvré{nbOuvres > 1 ? "s" : ""} couvert{nbOuvres > 1 ? "s" : ""} (week-ends non comptés).</p>
          )}
          {nbPlanifiesJours > 0 && (
            <p className="text-sm text-destructive">
              {nbPlanifiesJours} jour{nbPlanifiesJours > 1 ? "s" : ""} déjà planifié{nbPlanifiesJours > 1 ? "s" : ""} sur cette période. Déplace-les ou supprime-les d&apos;abord.
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="conge-libelle">Libellé (privé)</Label>
            <Input id="conge-libelle" placeholder="ex. vacances d'hiver" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
          </div>
        </form>
      </SidePanel>

      <ConfirmDialog
        open={confirmerSuppression}
        onOpenChange={setConfirmerSuppression}
        title="Supprimer cette période ?"
        description="Cette action est irréversible."
        confirmLabel="Supprimer"
        destructive
        onConfirm={() => { setConfirmerSuppression(false); supprimer(); }}
      />
    </>
  );
}
