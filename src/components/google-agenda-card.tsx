"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { etatGoogle, type EtatGoogle } from "@/lib/calendrier-data";

/** Carte Google Agenda de l'onglet Intégrations (phase B du calendrier). */
export function GoogleAgendaCard() {
  const [etat, setEtat] = useState<EtatGoogle | null>(null);

  useEffect(() => {
    let annule = false;
    etatGoogle().then((e) => { if (!annule) setEtat(e); });
    return () => { annule = true; };
  }, []);

  const connecte = etat?.connecte === true;
  const expire = etat?.raison === "expire";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Google Agenda
          {etat && (connecte ? <Badge variant="default">Connecté</Badge> : <Badge variant="secondary">Non connecté</Badge>)}
        </CardTitle>
        <CardDescription>
          Les jours en présentiel (et les jours à distance cochés « bloquer ») créent un événement « Occupé » dans ton agenda principal,
          pour que cal.com ne propose pas ces créneaux. Les événements existants de ton agenda sont seulement affichés, ils ne bloquent rien.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {expire && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden />
            <span>La connexion à Google a expiré. Reconnecte-toi pour reprendre la synchronisation.</span>
          </div>
        )}
        {etat?.raison === "erreur" && (
          <p className="text-sm text-muted-foreground">Impossible de vérifier la connexion pour le moment.</p>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {connecte ? "Synchronisation disponible depuis le calendrier." : "Non connecté."}
          </span>
          <Button onClick={() => signIn("google", { callbackUrl: "/parametres" })} variant={connecte ? "outline" : "default"}>
            {connecte ? "Reconnecter" : expire ? "Reconnecter Google Agenda" : "Connecter Google Agenda"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
