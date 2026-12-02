"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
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
  /** Entrées de la période affichée : bloquent la pose de congés sur des jours planifiés. */
  entrees: JourCalendrier[];
  conges: Conge[];
  dateDefaut?: string;
  onSaved: () => void;
}

export function CongesPanel({ open, onOpenChange, entrees, conges, dateDefaut, onSaved }: Props) {
  // Le parent remonte ce composant à chaque ouverture (clé) : l'état initial se calcule ici, sans effet.
  const dateInitiale = dateDefaut ?? new Date().toISOString().slice(0, 10);
  const [type, setType] = useState<TypeConge>("conges");
  const [debut, setDebut] = useState(dateInitiale);
  const [fin, setFin] = useState(dateInitiale);
  const [libelle, setLibelle] = useState("");
  const [saving, setSaving] = useState(false);
  const [aSupprimer, setASupprimer] = useState<Conge | null>(null);

  const plageValide = !!debut && !!fin && fin >= debut;
  // Jours planifiés sur la plage (week-ends exclus : ils ne sont pas planifiables comme congés non plus).
  const planifies = plageValide ? entrees.filter((e) => e.date >= debut && e.date <= fin) : [];
  const nbPlanifiesJours = new Set(planifies.map((e) => e.date)).size;
  const nbOuvres = plageValide ? plageDates(debut, fin).filter((d) => !estWeekend(d)).length : 0;

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!plageValide) return;
    if (planifies.length > 0) {
      return toast.error(`${nbPlanifiesJours} jour${nbPlanifiesJours > 1 ? "s" : ""} déjà planifié${nbPlanifiesJours > 1 ? "s" : ""} sur cette période. Déplace-les ou supprime-les d'abord.`);
    }
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("calendrier_conges").insert({
      type,
      date_debut: debut,
      date_fin: fin,
      libelle: libelle.trim(),
    });
    setSaving(false);
    if (error) return toast.error("Impossible d'enregistrer ces congés.");
    toast.success(`${type === "conges" ? "Congés" : "Indisponibilité"} ajouté${type === "conges" ? "s" : "e"} · ${formatJours(nbOuvres)} ouvré${nbOuvres > 1 ? "s" : ""}`);
    onOpenChange(false);
    onSaved();
  }

  async function supprimer(c: Conge) {
    const supabase = createClient();
    const { error } = await supabase.from("calendrier_conges").delete().eq("id", c.id);
    if (error) return toast.error("Impossible de supprimer.");
    toast.success("Congé supprimé");
    onSaved();
  }

  return (
    <>
      <SidePanel
        open={open}
        onOpenChange={onOpenChange}
        title="Ajouter des congés"
        description="Indisponibilité du freelance. Jamais montrée aux clients."
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit" form="form-conges" disabled={saving || !plageValide || planifies.length > 0}>
              {saving ? "Enregistrement…" : "Ajouter"}
            </Button>
          </>
        }
      >
        <form id="form-conges" onSubmit={enregistrer} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Type *</Label>
            <Segmented label="Type" value={type} onChange={setType} options={TYPES} className="w-full justify-between" />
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
          {plageValide && planifies.length > 0 && (
            <p className="text-sm text-destructive">
              {nbPlanifiesJours} jour{nbPlanifiesJours > 1 ? "s" : ""} déjà planifié{nbPlanifiesJours > 1 ? "s" : ""} sur cette période. Déplace-les ou supprime-les d&apos;abord.
            </p>
          )}
          {plageValide && planifies.length === 0 && (
            <p className="text-xs text-muted-foreground">{formatJours(nbOuvres)} ouvré{nbOuvres > 1 ? "s" : ""} couvert{nbOuvres > 1 ? "s" : ""} (week-ends non comptés).</p>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="conge-libelle">Libellé (privé)</Label>
            <Input id="conge-libelle" placeholder="ex. vacances d'hiver" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
          </div>

          {conges.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <p className="text-sm font-medium">Sur la période affichée</p>
              {conges.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate">
                    {c.type === "conges" ? "Congés" : "Indisponible"} · {c.date_debut} → {c.date_fin}{c.libelle ? ` · ${c.libelle}` : ""}
                  </span>
                  <Button type="button" variant="ghost" size="icon" aria-label="Supprimer" onClick={() => setASupprimer(c)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </form>
      </SidePanel>

      <ConfirmDialog
        open={aSupprimer !== null}
        onOpenChange={(o) => { if (!o) setASupprimer(null); }}
        title="Supprimer ce congé ?"
        description="Cette action est irréversible."
        confirmLabel="Supprimer"
        destructive
        onConfirm={() => { if (aSupprimer) supprimer(aSupprimer); setASupprimer(null); }}
      />
    </>
  );
}
