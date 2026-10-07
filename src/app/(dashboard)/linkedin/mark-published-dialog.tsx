"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PublicationLinkedIn } from "@/lib/types";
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
import { toast } from "sonner";

interface MarkPublishedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  publication: PublicationLinkedIn | null;
  onSaved: () => void;
}

export function MarkPublishedDialog({
  open,
  onOpenChange,
  publication,
  onSaved,
}: MarkPublishedDialogProps) {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [datePublication, setDatePublication] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [lienLinkedIn, setLienLinkedIn] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!lienLinkedIn.trim()) {
      toast.error("Lien LinkedIn requis");
      return;
    }

    if (!datePublication) {
      toast.error("Date publication requise");
      return;
    }

    if (!publication?.id) return;

    setLoading(true);

    try {
      const { error } = await supabase
        .from("publications_linkedin")
        .update({
          statut: "publie",
          date_publication: datePublication,
          lien_linkedin: lienLinkedIn.trim(),
        })
        .eq("id", publication.id);

      if (error) {
        toast.error("Erreur", { description: error.message });
      } else {
        toast.success("Publication marquée comme publiée");
        onOpenChange(false);
        onSaved();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Marquer comme publié</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="date-pub">Date de publication</Label>
            <Input
              id="date-pub"
              type="date"
              value={datePublication}
              onChange={(e) => setDatePublication(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="lien-linkedin">Lien LinkedIn</Label>
            <Input
              id="lien-linkedin"
              type="url"
              placeholder="https://linkedin.com/feed/update/..."
              value={lienLinkedIn}
              onChange={(e) => setLienLinkedIn(e.target.value)}
            />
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
              {loading ? "Enregistrement..." : "Publié"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
