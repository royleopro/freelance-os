import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ajouterJours, corpsEvenement, doitBloquer, type JourCalendrier } from "@/lib/calendrier";
import { clientGoogle, reponseErreur } from "@/lib/google-calendrier-serveur";

/**
 * Pousse vers Google Agenda les créneaux bloquants de la période (§5 de la spec) :
 * - présentiel, et distance si « bloquer » est coché : un événement « Occupé » ;
 * - tout événement Freelance OS qui ne doit plus bloquer (ou dont l'entrée a été supprimée) est retiré.
 * Les événements Google affichés dans l'app ne sont jamais lus ici pour bloquer quoi que ce soit.
 */
export async function POST(request: NextRequest) {
  const { debut, fin } = (await request.json().catch(() => ({}))) as { debut?: string; fin?: string };
  if (!debut || !fin || fin < debut) {
    return NextResponse.json({ erreur: "parametres" }, { status: 400 });
  }

  try {
    const cal = await clientGoogle();
    const supabase = await createClient();
    const calendarId = "primary";

    const [joursRes, projetsRes] = await Promise.all([
      supabase.from("calendrier_jours").select("*").gte("date", debut).lte("date", fin),
      supabase.from("projets").select("id, nom"),
    ]);
    if (joursRes.error) throw joursRes.error;
    if (projetsRes.error) throw projetsRes.error;
    const jours = (joursRes.data as JourCalendrier[]) ?? [];
    const noms = new Map((projetsRes.data as { id: string; nom: string }[]).map((p) => [p.id, p.nom]));

    // Événements Freelance OS déjà présents sur la période, indexés par identifiant d'entrée.
    const existants = new Map<string, string>();
    let pageToken: string | undefined;
    do {
      const res = await cal.events.list({
        calendarId,
        timeMin: `${ajouterJours(debut, -1)}T00:00:00Z`,
        timeMax: `${ajouterJours(fin, 2)}T00:00:00Z`,
        singleEvents: true,
        maxResults: 250,
        pageToken,
      });
      for (const e of res.data.items ?? []) {
        const entryId = e.extendedProperties?.private?.freelanceOsEntryId;
        if (entryId && e.id) existants.set(entryId, e.id);
      }
      pageToken = res.data.nextPageToken ?? undefined;
    } while (pageToken);

    let crees = 0;
    let misesAJour = 0;
    let supprimes = 0;

    for (const j of jours) {
      if (!doitBloquer(j)) {
        // Ne doit plus bloquer : on retire l'événement éventuel.
        if (j.google_event_id) {
          await supabase.from("calendrier_jours").update({ google_event_id: null }).eq("id", j.id);
        }
        continue;
      }
      const corps = corpsEvenement(j, noms.get(j.projet_id) ?? "Projet");
      const eventId = existants.get(j.id);
      if (eventId) {
        await cal.events.patch({ calendarId, eventId, requestBody: corps });
        existants.delete(j.id);
        misesAJour++;
      } else {
        const cree = await cal.events.insert({
          calendarId,
          requestBody: { ...corps, extendedProperties: { private: { freelanceOsEntryId: j.id } } },
        });
        if (cree.data.id && cree.data.id !== j.google_event_id) {
          await supabase.from("calendrier_jours").update({ google_event_id: cree.data.id }).eq("id", j.id);
        }
        crees++;
      }
    }

    // Restant : entrées supprimées ou qui ne doivent plus bloquer.
    for (const eventId of existants.values()) {
      try {
        await cal.events.delete({ calendarId, eventId });
        supprimes++;
      } catch (e) {
        // Déjà supprimé côté Google : rien à faire. Toute autre erreur (dont connexion expirée) est remontée.
        const code = (e as { code?: number })?.code;
        if (code !== 404 && code !== 410) throw e;
      }
    }

    return NextResponse.json({ crees, misesAJour, supprimes });
  } catch (e) {
    return reponseErreur(e);
  }
}
