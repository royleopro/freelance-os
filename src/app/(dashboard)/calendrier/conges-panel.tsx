"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
  conges: Conge[];
  /** Période à modifier, si on arrive depuis le dialogue du jour. Absent = ajout. */
  congeInitial?: Conge | null;
  dateDefaut?: string;
  onSaved: () => void;
}

function libelleConge(c: Conge) {
  return `${c.type === "conges" ? "Congés" : "Indisponible"} · ${c.date_debut} → ${c.date_fin}${c.libelle ? ` · ${c.libelle}` : ""}`;
}

export function CongesPanel({ open, onOpenChange, conges, congeInitial, dateDefaut, onSaved }: Props) {
  // Le parent remonte ce composant à chaque ouverture (clé) : l'état initial se calcule ici, sans effet.
  const dateInitiale = dateDefaut ?? new Date().toISOString().slice(0, 10);
  const [editId, setEditId] = useState<string | null>(congeInitial?.id ?? null);
  const [type, setType] = useState<TypeConge>(congeInitial?.type ?? "conges");
  const [debut, setDebut] = useState(congeInitial?.date_debut ?? dateInitiale);
  const [fin, setFin] = useState(congeInitial?.date_fin ?? dateInitiale);
  const [libelle, setLibelle] = useState(congeInitial?.libelle ?? "");
  const [saving, setSaving] = useState(false);
  const [aSupprimer, setASupprimer] = useState<Conge | null>(null);
  // Jours planifiés sur la plage, relus en base à chaque enregistrement.
  const [planifies, setPlanifies] = useState<JourCalendrier[]>([]);

  const enEdition = editId !== null;
  const plageValide = !!debut && !!fin && fin >= debut;
  const nbPlanifiesJours = new Set(planifies.map((e) => e.date)).size;
  const nbOuvres = plageValide ? plageDates(debut, fin).filter((d) => !estWeekend(d)).length : 0;

  /** Remplit le formulaire avec une période existante, ou vide pour un ajout. */
  function remplir(c: Conge | null) {
    setEditId(c?.id ?? null);
    setType(c?.type ?? "conges");
    setDebut(c?.date_debut ?? dateInitiale);
    setFin(c?.date_fin ?? dateInitiale);
    setLibelle(c?.libelle ?? "");
    setPlanifies([]);
  }

  async function verifierPlanifies(d: string, f: string): Promise<JourCalendrier[]> {
    const supabase = createClient();
    const { data, error } = await supabase.from("calendrier_jours").select("*").gte("date", d).lte("date", f);
    if (error) throw error;
    return (data as JourCalendrier[]) ?? [];
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!plageValide) return;
    setSaving(true);
    let trouves: JourCalendrier[];
    try {
      trouves = await verifierPlanifies(debut, fin);
    } catch {
      setSaving(false);
      return toast.error("Impossible de vérifier le calendrier.");
    }
    setPlanifies(trouves);
    if (trouves.length > 0) {
      setSaving(false);
      const n = new Set(trouves.map((t) => t.date)).size;
      return toast.error(`${n} jour${n > 1 ? "s" : ""} déjà planifié${n > 1 ? "s" : ""} sur cette période. Déplace-les ou supprime-les d'abord.`);
    }

    const supabase = createClient();
    const valeurs = { type, date_debut: debut, date_fin: fin, libelle: libelle.trim() };
    const { error } = enEdition
      ? await supabase.from("calendrier_conges").update(valeurs).eq("id", editId)
      : await supabase.from("calendrier_conges").insert(valeurs);
    setSaving(false);
    if (error) return toast.error(enEdition ? "Impossible de modifier ces congés." : "Impossible d'enregistrer ces congés.");
    toast.success(`${enEdition ? "Période modifiée" : type === "conges" ? "Congés ajoutés" : "Indisponibilité ajoutée"} · ${formatJours(nbOuvres)} ouvré${nbOuvres > 1 ? "s" : ""}`);
    onOpenChange(false);
    onSaved();
  }

  async function supprimer(c: Conge) {
    const supabase = createClient();
    const { error } = await supabase.from("calendrier_conges").delete().eq("id", c.id);
    if (error) return toast.error("Impossible de supprimer.");
    toast.success("Congé supprimé");
    if (c.id === editId) remplir(null);
    onSaved();
  }

  const congeEdite = conges.find((c) => c.id === editId) ?? null;

  return (
    <>
      <SidePanel
        open={open}
        onOpenChange={onOpenChange}
        title={enEdition ? "Modifier la période" : "Ajouter des congés"}
        description="Indisponibilité du freelance. Jamais montrée aux clients."
        footer={
          <>
            {enEdition && congeEdite && (
              <Button type="button" variant="destructive" onClick={() => setASupprimer(congeEdite)} className="mr-auto">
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
          {enEdition && (
            <Button type="button" variant="ghost" className="self-start" onClick={() => remplir(null)}>
              <Plus data-icon="inline-start" /> Nouvelle période
            </Button>
          )}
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

          {conges.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <p className="text-sm font-medium">Sur la période affichée</p>
              {conges.map((c) => (
                <div key={c.id} className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-sm ${c.id === editId ? "bg-secondary" : ""}`}>
                  <span className="min-w-0 truncate">{libelleConge(c)}</span>
                  <div className="flex shrink-0">
                    <Button type="button" variant="ghost" size="icon" aria-label="Modifier cette période" onClick={() => remplir(c)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Supprimer cette période" onClick={() => setASupprimer(c)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </form>
      </SidePanel>

      <ConfirmDialog
        open={aSupprimer !== null}
        onOpenChange={(o) => { if (!o) setASupprimer(null); }}
        title="Supprimer cette période ?"
        description="Cette action est irréversible."
        confirmLabel="Supprimer"
        destructive
        onConfirm={() => { if (aSupprimer) supprimer(aSupprimer); setASupprimer(null); }}
      />
    </>
  );
}
