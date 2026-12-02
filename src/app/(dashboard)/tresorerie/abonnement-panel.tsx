"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Abonnement } from "@/lib/types";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const CATEGORIES_ABONNEMENT = [
  "Outils design", "Dev & code", "Marketing", "Compta", "Bureau", "Assurance",
  "Mutuelle", "Logiciel", "IA", "Ressources design", "Divers", "Banque", "Télécom",
];

interface Props {
  /** Abonnement à modifier ; null = création. */
  abonnement: Abonnement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (abo: Abonnement, creation: boolean) => void;
}

/** Création et modification d'un abonnement (panneau latéral, comme la maquette). */
export function AbonnementPanel({ abonnement, open, onOpenChange, onSaved }: Props) {
  const [nom, setNom] = useState(abonnement?.nom ?? "");
  const [categorie, setCategorie] = useState(abonnement?.categorie ?? "Divers");
  const [periodicite, setPeriodicite] = useState<"mensuel" | "annuel">(abonnement?.periodicite ?? "mensuel");
  const [montant, setMontant] = useState(abonnement ? String(abonnement.montant).replace(".", ",") : "");
  const [saving, setSaving] = useState(false);

  const cout = parseFloat(montant.replace(",", "."));
  const valide = nom.trim() !== "" && cout >= 0 && !Number.isNaN(cout);

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!valide || saving) return;
    setSaving(true);
    const supabase = createClient();
    const donnees = { nom: nom.trim(), categorie, periodicite, montant: cout };
    if (abonnement) {
      const { data, error } = await supabase.from("abonnements").update(donnees).eq("id", abonnement.id).select().single();
      setSaving(false);
      if (error) return toast.error("Erreur de sauvegarde");
      onSaved(data as Abonnement, false);
    } else {
      const { data, error } = await supabase.from("abonnements").insert({ ...donnees, actif: true }).select().single();
      setSaving(false);
      if (error) return toast.error("Erreur lors de l'ajout");
      onSaved(data as Abonnement, true);
    }
    onOpenChange(false);
  }

  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={abonnement ? "Modifier l'abonnement" : "Nouvel abonnement"}
      description="Il sera compté dans tes frais mensuels."
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" form="form-abonnement" disabled={!valide || saving}>
            {saving ? "Enregistrement…" : abonnement ? "Enregistrer" : "Ajouter"}
          </Button>
        </>
      }
    >
      <form id="form-abonnement" onSubmit={enregistrer} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="abo-nom">Nom</Label>
          <Input id="abo-nom" placeholder="Nom" value={nom} onChange={(e) => setNom(e.target.value)} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="abo-categorie">Catégorie</Label>
            <Select value={categorie} items={CATEGORIES_ABONNEMENT.map((c) => ({ value: c, label: c }))} onValueChange={(v) => setCategorie(v ?? "Divers")}>
              <SelectTrigger id="abo-categorie" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES_ABONNEMENT.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="abo-periodicite">Périodicité</Label>
            <Select value={periodicite} items={[{ value: "mensuel", label: "Mensuelle" }, { value: "annuel", label: "Annuelle" }]} onValueChange={(v) => setPeriodicite((v ?? "mensuel") as "mensuel" | "annuel")}>
              <SelectTrigger id="abo-periodicite" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mensuel">Mensuelle</SelectItem>
                <SelectItem value="annuel">Annuelle</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="abo-montant">Montant par période (€)</Label>
          <Input id="abo-montant" inputMode="decimal" placeholder="0" value={montant} onChange={(e) => setMontant(e.target.value)} required />
        </div>
      </form>
    </SidePanel>
  );
}
