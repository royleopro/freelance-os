"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Devis, DevisStatut } from "@/lib/types";
import { DatePicker } from "@/components/date-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ProjetOption } from "./add-heures-form";
import { cn } from "@/lib/utils";

const STATUTS: { value: DevisStatut; label: string }[] = [
  { value: "en_cours", label: "En cours" },
  { value: "signe", label: "Signé" },
  { value: "refuse", label: "Refusé" },
];

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Formulaire devis — partagé (Dashboard, Devis, Projets).
 * - Sans `devis` : création.
 * - Avec `devis` : modification (+ bouton supprimer si `onDelete`).
 */
export function CreateDevisForm({
  projets,
  defaultProjetId,
  devis,
  onSaved,
  onDelete,
  className,
}: {
  projets: ProjetOption[];
  defaultProjetId?: string;
  devis?: Devis | null;
  onSaved: () => void;
  onDelete?: () => void;
  className?: string;
}) {
  const [projetId, setProjetId] = useState(devis?.projet_id ?? defaultProjetId ?? "");
  const [libelle, setLibelle] = useState(devis?.libelle ?? "");
  const [montant, setMontant] = useState(devis ? String(devis.montant_total) : "");
  const [joursSignes, setJoursSignes] = useState(devis ? String(devis.jours_signes ?? "") : "");
  const [baseJournee, setBaseJournee] = useState(String(devis?.base_journee ?? 7));
  const [statut, setStatut] = useState<DevisStatut>(devis?.statut ?? "signe");
  const [dateSignature, setDateSignature] = useState(devis?.date_signature ?? todayIso());
  const [dateDebut, setDateDebut] = useState(devis?.date_debut ?? "");
  const [dateFin, setDateFin] = useState(devis?.date_fin ?? "");
  const [saving, setSaving] = useState(false);

  const canSubmit = Boolean(projetId && libelle.trim() && montant) && !saving;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    const payload = {
      projet_id: projetId,
      libelle: libelle.trim(),
      montant_total: parseFloat(montant),
      jours_signes: joursSignes ? parseFloat(joursSignes) : 0,
      base_journee: parseInt(baseJournee, 10) || 7,
      statut,
      date_signature: statut === "signe" ? dateSignature : null,
      date_debut: dateDebut || null,
      date_fin: dateFin || null,
    };
    const supabase = createClient();
    const { error } = devis
      ? await supabase.from("devis").update(payload).eq("id", devis.id)
      : await supabase.from("devis").insert(payload);
    setSaving(false);
    if (error) {
      toast.error("Erreur", { description: devis ? "Impossible de modifier le devis." : "Impossible de créer le devis." });
      return;
    }
    toast.success(devis ? "Devis modifié" : "Devis créé");
    if (!devis) {
      setLibelle("");
      setMontant("");
      setJoursSignes("");
    }
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="devis-projet">Projet</Label>
        <Select value={projetId} items={projets.map((p) => ({ value: p.id, label: p.nom }))} onValueChange={(v) => setProjetId(v ?? "")}>
          <SelectTrigger id="devis-projet" className="w-full">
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
        <Label htmlFor="devis-libelle">Libellé</Label>
        <Input id="devis-libelle" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-montant">Montant (€)</Label>
          <Input id="devis-montant" type="number" inputMode="decimal" min={0} step="0.01" value={montant} onChange={(e) => setMontant(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-jours">Jours signés</Label>
          <Input id="devis-jours" type="number" inputMode="decimal" min={0} step="0.5" value={joursSignes} onChange={(e) => setJoursSignes(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-base">Base journée (h)</Label>
          <Input id="devis-base" type="number" inputMode="numeric" min={1} max={12} value={baseJournee} onChange={(e) => setBaseJournee(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-statut">Statut</Label>
          <Select value={statut} items={STATUTS} onValueChange={(v) => setStatut((v ?? "signe") as DevisStatut)}>
            <SelectTrigger id="devis-statut" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {statut === "signe" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-signature">Date de signature</Label>
          <DatePicker id="devis-signature" value={dateSignature} onChange={setDateSignature} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-debut">Début</Label>
          <DatePicker id="devis-debut" value={dateDebut} onChange={setDateDebut} placeholder="Optionnel" max={dateFin || undefined} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="devis-fin">Fin</Label>
          <DatePicker id="devis-fin" value={dateFin} onChange={setDateFin} placeholder="Optionnel" min={dateDebut || undefined} />
        </div>
      </div>

      <div className="sticky bottom-0 -mx-6 -mb-6 mt-2 flex items-center justify-between gap-2 border-t border-border bg-card px-6 py-4 max-desk:-mx-4 max-desk:-mb-6 max-desk:px-4">
        {devis && onDelete ? (
          <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDelete}>
            Supprimer
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={!canSubmit}>
          {saving ? "Enregistrement…" : devis ? "Enregistrer" : "Créer le devis"}
        </Button>
      </div>
    </form>
  );
}
