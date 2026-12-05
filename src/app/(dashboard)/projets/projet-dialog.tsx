"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PROJET_LOGO_BUCKET, extensionLogo, urlLogoProjet } from "@/lib/projet-logo";
import { toast } from "sonner";
import type { Projet, ProjetStatut, ProjetType } from "@/lib/types";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IdentiteChoix } from "@/components/projet-identite";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProjetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  projet?: Projet | null;
}

const emptyForm = {
  nom: "",
  client: "",
  statut: "prospection" as ProjetStatut,
  type: "client" as ProjetType,
  tjm: "",
  date_debut: "",
  deadline: "",
  couleur: null as string | null,
  icone: null as string | null,
  logo_path: null as string | null,
  logoFile: null as File | null,
};

function projetToForm(p: Projet) {
  return {
    nom: p.nom,
    client: p.client,
    statut: p.statut,
    type: p.type,
    tjm: p.tjm ? String(p.tjm) : "",
    date_debut: p.date_debut ?? "",
    deadline: p.deadline ?? "",
    couleur: p.couleur ?? null,
    icone: p.icone ?? null,
    logo_path: p.logo_path ?? null,
    logoFile: null as File | null,
  };
}

export function ProjetDialog({
  open,
  onOpenChange,
  onSaved,
  projet,
}: ProjetDialogProps) {
  const isEdit = !!projet;
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // Réinitialise le formulaire à l'ouverture (ajustement pendant le rendu, sans effet)
  const formKey = open ? (projet?.id ?? "new") : null;
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  if (formKey !== syncedKey) {
    setSyncedKey(formKey);
    if (formKey !== null) setForm(projet ? projetToForm(projet) : emptyForm);
  }

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function setIdentite(field: "couleur" | "icone", value: string | null) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  /** Fichier choisi : il sera envoyé à l'enregistrement. null : logo retiré. */
  function setLogo(fichier: File | null) {
    setForm((prev) => ({ ...prev, logoFile: fichier, logo_path: fichier ? prev.logo_path : null }));
  }

  // Aperçu local du fichier choisi, libéré quand il change ou au démontage
  const apercuLocal = useMemo(() => (form.logoFile ? URL.createObjectURL(form.logoFile) : null), [form.logoFile]);
  useEffect(() => () => {
    if (apercuLocal) URL.revokeObjectURL(apercuLocal);
  }, [apercuLocal]);
  const logoSrc = apercuLocal ?? urlLogoProjet(form.logo_path);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nom.trim()) return;

    setSaving(true);
    const supabase = createClient();
    const storage = supabase.storage.from(PROJET_LOGO_BUCKET);

    // 1. Logo choisi : envoi dans le bucket avant d'enregistrer le projet
    let logoPath = form.logo_path;
    let logoEnvoye: string | null = null;
    if (form.logoFile) {
      const ext = extensionLogo(form.logoFile);
      if (!ext) {
        setSaving(false);
        toast.error("Erreur", { description: "Format de logo non accepté." });
        return;
      }
      logoPath = `${crypto.randomUUID()}.${ext}`;
      const { error: errLogo } = await storage.upload(logoPath, form.logoFile, { contentType: form.logoFile.type });
      if (errLogo) {
        setSaving(false);
        toast.error("Erreur", { description: "Impossible d'importer le logo." });
        return;
      }
      logoEnvoye = logoPath;
    }

    const payload = {
      nom: form.nom.trim(),
      client: form.client.trim(),
      statut: form.statut,
      type: form.type,
      tjm: parseFloat(form.tjm) || 0,
      date_debut: form.date_debut || null,
      deadline: form.deadline || null,
      couleur: form.couleur,
      icone: form.icone,
      logo_path: logoPath,
    };

    const { error } = isEdit
      ? await supabase.from("projets").update(payload).eq("id", projet.id)
      : await supabase.from("projets").insert(payload);

    setSaving(false);
    if (error) {
      // Rien n'a été enregistré : on retire le fichier envoyé pour ne pas laisser de doublon
      if (logoEnvoye) await storage.remove([logoEnvoye]);
      toast.error("Erreur", {
        description: isEdit
          ? "Impossible de modifier le projet."
          : "Impossible de creer le projet.",
      });
      return;
    }

    // 2. Ancien logo remplacé ou retiré : on supprime le fichier devenu inutile
    const logoAncien = isEdit ? projet.logo_path : null;
    if (logoAncien && logoAncien !== logoPath) await storage.remove([logoAncien]);

    toast.success(isEdit ? "Projet modifie" : "Projet cree");
    onOpenChange(false);
    onSaved();
  }

  return (
    <SidePanel open={open} onOpenChange={onOpenChange} title={<>{isEdit ? "Modifier le projet" : "Nouveau projet"}</>} description={<>{isEdit
              ? "Modifiez les informations du projet."
              : "Remplissez les informations du projet."}</>}
      footer={<><Button type="submit" form="formulaire-panneau" disabled={saving || !form.nom.trim()}>
              {saving
                ? "Enregistrement..."
                : isEdit
                  ? "Enregistrer"
                  : "Creer le projet"}
            </Button></>}>
        <form id="formulaire-panneau" onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-end gap-3">
            <IdentiteChoix
              couleur={form.couleur}
              icone={form.icone}
              type={form.type}
              logoSrc={logoSrc}
              onCouleurChange={(c) => setIdentite("couleur", c)}
              onIconeChange={(i) => setIdentite("icone", i)}
              onLogoChange={setLogo}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor="nom">Nom du projet *</Label>
              <Input
                id="nom"
                placeholder="Ex: Refonte site web"
                value={form.nom}
                onChange={(e) => update("nom", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="client">Client</Label>
            <Input
              id="client"
              placeholder="Nom du client"
              value={form.client}
              onChange={(e) => update("client", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Statut</Label>
              <Select
                value={form.statut}
                onValueChange={(v) => {
                  if (v) update("statut", v);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="prospection">Prospection</SelectItem>
                  <SelectItem value="en_cours">En cours</SelectItem>
                  <SelectItem value="cloture">Cloture</SelectItem>
                  <SelectItem value="pas_signe">Pas signe</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => {
                  if (v) update("type", v);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="interne">Interne</SelectItem>
                  <SelectItem value="prospect">Prospect</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tjm">TJM (EUR)</Label>
            <Input
              id="tjm"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={form.tjm}
              onChange={(e) => update("tjm", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date_debut">Date debut</Label>
              <Input
                id="date_debut"
                type="date"
                value={form.date_debut}
                onChange={(e) => update("date_debut", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deadline">Deadline</Label>
              <Input
                id="deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => update("deadline", e.target.value)}
              />
            </div>
          </div>

          
        </form>
      
    </SidePanel>
  );
}
