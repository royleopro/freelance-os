"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createClient } from "@/lib/supabase/client";
import type { ProjetCalendrier } from "@/lib/calendrier-data";

/** Jeton aléatoire de 48 caractères hexadécimaux. */
function nouveauToken(): string {
  const octets = new Uint8Array(24);
  crypto.getRandomValues(octets);
  return Array.from(octets, (o) => o.toString(16).padStart(2, "0")).join("");
}

function urlPublique(token: string): string {
  return `${window.location.origin}/dispo/${token}`;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projets: ProjetCalendrier[];
  onSaved: () => void;
}

export function PartagePanel({ open, onOpenChange, projets, onSaved }: Props) {
  const [aConfirmer, setAConfirmer] = useState<{ projet: ProjetCalendrier; action: "regenerer" | "desactiver" } | null>(null);
  // Seuls les projets clients actifs ou en prospection peuvent être partagés.
  const partageables = projets.filter(
    (p) => p.type === "client" && (p.statut === "en_cours" || p.statut === "prospection")
  );

  async function definirToken(projet: ProjetCalendrier, token: string | null) {
    const supabase = createClient();
    const { error } = await supabase.from("projets").update({ dispo_token: token }).eq("id", projet.id);
    if (error) return toast.error("Impossible de mettre à jour le lien.");
    onSaved();
  }

  async function activer(projet: ProjetCalendrier, actif: boolean) {
    if (actif) {
      await definirToken(projet, nouveauToken());
      toast.success("Lien activé");
    } else {
      setAConfirmer({ projet, action: "desactiver" });
    }
  }

  async function copier(token: string) {
    await navigator.clipboard.writeText(urlPublique(token));
    toast.success("Lien copié");
  }

  return (
    <>
      <SidePanel
        open={open}
        onOpenChange={onOpenChange}
        title="Partager mes disponibilités"
        description="Chaque projet externe a son lien. Le client voit ses jours ; le reste est « Indisponible »."
      >
        <div className="flex flex-col gap-4">
          {partageables.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun projet externe à partager.</p>
          )}
          {partageables.map((p) => (
            <div key={p.id} className="flex flex-col gap-3 rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{p.nom}</span>
                  <span className="text-xs text-muted-foreground">{p.client || "Client non renseigné"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Lien actif</span>
                  <Switch checked={!!p.dispo_token} onCheckedChange={(v) => activer(p, Boolean(v))} aria-label={`Lien actif pour ${p.nom}`} />
                </div>
              </div>
              {p.dispo_token && (
                <>
                  <div className="flex items-center gap-2">
                    <Input readOnly value={urlPublique(p.dispo_token)} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
                    <Button type="button" variant="outline" size="icon" aria-label="Copier le lien" onClick={() => copier(p.dispo_token!)}>
                      <Copy className="size-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => window.open(urlPublique(p.dispo_token!), "_blank", "noopener")}>
                      <ExternalLink data-icon="inline-start" /> Voir comme le client
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setAConfirmer({ projet: p, action: "regenerer" })}>
                      <RefreshCw data-icon="inline-start" /> Régénérer le lien
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Un lien ne montre que les jours de son projet et des créneaux « Indisponible ». Les congés, les notes et les autres clients ne sont jamais visibles.
          </p>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={aConfirmer !== null}
        onOpenChange={(o) => { if (!o) setAConfirmer(null); }}
        title={aConfirmer?.action === "regenerer" ? "Régénérer le lien ?" : "Désactiver le lien ?"}
        description={
          aConfirmer?.action === "regenerer"
            ? "L'ancien lien ne fonctionnera plus. Pense à envoyer le nouveau au client."
            : "Le client ne pourra plus consulter ses disponibilités avec ce lien."
        }
        confirmLabel={aConfirmer?.action === "regenerer" ? "Régénérer" : "Désactiver"}
        destructive={aConfirmer?.action === "desactiver"}
        onConfirm={() => {
          if (!aConfirmer) return;
          const { projet, action } = aConfirmer;
          definirToken(projet, action === "regenerer" ? nouveauToken() : null);
          toast.success(action === "regenerer" ? "Nouveau lien créé" : "Lien désactivé");
          setAConfirmer(null);
        }}
      />
    </>
  );
}
