"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PublicationLinkedIn, Projet } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface PublicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  publication?: PublicationLinkedIn | null;
  onSaved: () => void;
}

const THEMES = [
  "Design",
  "Développement",
  "Business",
  "Stratégie",
  "Personal branding",
  "Conseil",
  "Autre",
];

export function PublicationDialog({
  open,
  onOpenChange,
  publication,
  onSaved,
}: PublicationDialogProps) {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [projets, setProjets] = useState<Projet[]>([]);
  const [loadingProjets, setLoadingProjets] = useState(true);

  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [lienFigma, setLienFigma] = useState("");
  const [theme, setTheme] = useState("Design");
  const [datePlanifiee, setDatePlanifiee] = useState("");
  const [projetId, setProjetId] = useState("");

  useEffect(() => {
    const fetchProjets = async () => {
      const { data } = await supabase
        .from("projets")
        .select("*")
        .order("nom", { ascending: true });
      setProjets(data || []);
      setLoadingProjets(false);
    };

    if (open) {
      fetchProjets();
      if (publication) {
        setTitre(publication.titre);
        setContenu(publication.contenu);
        setLienFigma(publication.lien_figma || "");
        setTheme(publication.theme);
        setDatePlanifiee(publication.date_planifiee || "");
        setProjetId(publication.projet_id || "");
      } else {
        setTitre("");
        setContenu("");
        setLienFigma("");
        setTheme("Design");
        setDatePlanifiee("");
        setProjetId("");
      }
    }
  }, [open, publication, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!titre.trim()) {
      toast.error("Titre requis");
      return;
    }

    if (!contenu.trim()) {
      toast.error("Contenu requis");
      return;
    }

    setLoading(true);

    try {
      const statut = datePlanifiee ? "planifie" : "brouillon";
      const payload = {
        titre: titre.trim(),
        contenu: contenu.trim(),
        lien_figma: lienFigma.trim() || null,
        theme,
        statut,
        date_planifiee: datePlanifiee || null,
        projet_id: projetId || null,
      };

      if (publication?.id) {
        const { error } = await supabase
          .from("publications_linkedin")
          .update(payload)
          .eq("id", publication.id);

        if (error) {
          toast.error("Erreur", { description: error.message });
        } else {
          toast.success("Publication mise à jour");
          onOpenChange(false);
          onSaved();
        }
      } else {
        const { error } = await supabase
          .from("publications_linkedin")
          .insert([payload]);

        if (error) {
          toast.error("Erreur", { description: error.message });
        } else {
          toast.success("Publication créée");
          onOpenChange(false);
          onSaved();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {publication ? "Modifier la publication" : "Nouvelle publication"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="titre">Titre</Label>
            <Input
              id="titre"
              placeholder="Titre de la publication"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contenu">Contenu</Label>
            <Textarea
              id="contenu"
              placeholder="Contenu de la publication LinkedIn"
              value={contenu}
              onChange={(e) => setContenu(e.target.value)}
              rows={6}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="lien-figma">Lien Figma (optionnel)</Label>
            <Input
              id="lien-figma"
              type="url"
              placeholder="https://figma.com/..."
              value={lienFigma}
              onChange={(e) => setLienFigma(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="theme">Thème</Label>
              <Select value={theme} onValueChange={(v) => setTheme(v ?? "")}>
                <SelectTrigger id="theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {THEMES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date-planifiee">Date planifiée (optionnel)</Label>
              <Input
                id="date-planifiee"
                type="date"
                value={datePlanifiee}
                onChange={(e) => setDatePlanifiee(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="projet">Projet lié (optionnel)</Label>
            <Select value={projetId} onValueChange={(v) => setProjetId(v ?? "")}>
              <SelectTrigger id="projet">
                <SelectValue placeholder="Sélectionner un projet..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Aucun projet</SelectItem>
                {projets.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              className="bg-brand-accent text-[var(--background)] hover:bg-[emerald-500]"
              disabled={loading}
            >
              {loading ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
