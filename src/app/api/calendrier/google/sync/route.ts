import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  corpsEvenement,
  corpsEvenementConge,
  doitBloquer,
  type Conge,
  type JourCalendrier,
} from "@/lib/calendrier";
import { clientGoogle, reponseErreur } from "@/lib/google-calendrier-serveur";

/** Marque posée sur tous les événements créés par l'app (propriété privée : invisible pour les autres). */
const MARQUE = "freelanceOs";
const CLE_ENTREE = "freelanceOsEntryId";
const CLE_CONGE = "freelanceOsCongeId";

type Attendu = { cle: string; corps: Record<string, unknown>; proprietes: Record<string, string>; google_event_id?: string | null; table: "calendrier_jours" | null; id: string };

interface EvenementExistant {
  id?: string | null;
  summary?: string | null;
  description?: string | null;
  transparency?: string | null;
  start?: { date?: string | null; dateTime?: string | null } | null;
  end?: { date?: string | null; dateTime?: string | null } | null;
}

/** Vrai si l'événement Google existant correspond déjà à ce qui est attendu (évite les appels inutiles). */
function identique(existant: EvenementExistant, corps: Record<string, unknown>): boolean {
  const c = corps as { summary: string; description: string; transparency: string; start: { date?: string; dateTime?: string }; end: { date?: string; dateTime?: string } };
  if (existant.summary !== c.summary || existant.description !== c.description || existant.transparency !== c.transparency) return false;
  const memeDebut = c.start.date
    ? existant.start?.date === c.start.date
    : existant.start?.dateTime?.slice(0, 16) === c.start.dateTime?.slice(0, 16);
  const memeFin = c.end.date
    ? existant.end?.date === c.end.date
    : existant.end?.dateTime?.slice(0, 16) === c.end.dateTime?.slice(0, 16);
  return !!memeDebut && !!memeFin;
}

/**
 * Réconcilie l'agenda principal avec le calendrier de Freelance OS (§5 de la spec, et congés) :
 * - présentiel, et distance si « bloquer » est coché : un événement « Occupé » ;
 * - chaque congé ou indisponibilité : un événement sur ses journées ;
 * - tout événement de l'app dont la source n'existe plus, ou ne doit plus bloquer, est retiré.
 * Les événements Google affichés dans l'app ne sont jamais utilisés pour bloquer quoi que ce soit.
 */
export async function POST() {
  try {
    const cal = await clientGoogle();
    const supabase = await createClient();
    const calendarId = "primary";

    const [joursRes, congesRes, projetsRes] = await Promise.all([
      supabase.from("calendrier_jours").select("*"),
      supabase.from("calendrier_conges").select("*"),
      supabase.from("projets").select("id, nom"),
    ]);
    if (joursRes.error) throw joursRes.error;
    if (congesRes.error) throw congesRes.error;
    if (projetsRes.error) throw projetsRes.error;
    const jours = (joursRes.data as (JourCalendrier & { google_event_id?: string | null })[]) ?? [];
    const conges = (congesRes.data as Conge[]) ?? [];
    const noms = new Map((projetsRes.data as { id: string; nom: string }[]).map((p) => [p.id, p.nom]));

    // Tous les événements créés par l'app, indexés par clé (entrée ou congé).
    const existants = new Map<string, EvenementExistant & { id: string }>();
    let pageToken: string | undefined;
    do {
      const res = await cal.events.list({
        calendarId,
        privateExtendedProperty: [`${MARQUE}=1`],
        singleEvents: true,
        maxResults: 250,
        pageToken,
      });
      for (const e of res.data.items ?? []) {
        const priv = e.extendedProperties?.private ?? {};
        if (!e.id) continue;
        if (priv[CLE_ENTREE]) existants.set(`j:${priv[CLE_ENTREE]}`, { ...e, id: e.id });
        if (priv[CLE_CONGE]) existants.set(`c:${priv[CLE_CONGE]}`, { ...e, id: e.id });
      }
      pageToken = res.data.nextPageToken ?? undefined;
    } while (pageToken);

    const attendus: Attendu[] = [];
    for (const j of jours) {
      if (!doitBloquer(j)) continue;
      attendus.push({
        cle: `j:${j.id}`,
        corps: corpsEvenement(j, noms.get(j.projet_id) ?? "Projet"),
        proprietes: { [MARQUE]: "1", [CLE_ENTREE]: j.id },
        table: "calendrier_jours",
        id: j.id,
      });
    }
    for (const c of conges) {
      attendus.push({
        cle: `c:${c.id}`,
        corps: corpsEvenementConge(c),
        proprietes: { [MARQUE]: "1", [CLE_CONGE]: c.id },
        table: null,
        id: c.id,
      });
    }
    const aGarder = new Set(attendus.map((a) => a.cle));

    let crees = 0;
    let misesAJour = 0;
    let inchanges = 0;
    for (const a of attendus) {
      const existant = existants.get(a.cle);
      if (existant) {
        existants.delete(a.cle);
        if (identique(existant, a.corps)) {
          inchanges++;
          continue;
        }
        await cal.events.patch({
          calendarId,
          eventId: existant.id,
          requestBody: { ...a.corps, extendedProperties: { private: a.proprietes } },
        });
        misesAJour++;
      } else {
        const cree = await cal.events.insert({
          calendarId,
          requestBody: { ...a.corps, extendedProperties: { private: a.proprietes } },
        });
        if (a.table && cree.data.id) {
          await supabase.from("calendrier_jours").update({ google_event_id: cree.data.id }).eq("id", a.id);
        }
        crees++;
      }
    }

    // Entrées qui ne bloquent plus : on oublie leur identifiant Google.
    for (const j of jours) {
      if (!doitBloquer(j) && j.google_event_id) {
        await supabase.from("calendrier_jours").update({ google_event_id: null }).eq("id", j.id);
      }
    }

    // Restant : événements dont la source a disparu ou ne doit plus bloquer.
    let supprimes = 0;
    for (const [cle, e] of existants) {
      if (aGarder.has(cle)) continue;
      try {
        await cal.events.delete({ calendarId, eventId: e.id });
        supprimes++;
      } catch (err) {
        // Déjà supprimé côté Google : rien à faire. Toute autre erreur (dont connexion expirée) est remontée.
        const code = (err as { code?: number })?.code;
        if (code !== 404 && code !== 410) throw err;
      }
    }

    return NextResponse.json({ crees, misesAJour, inchanges, supprimes });
  } catch (e) {
    return reponseErreur(e);
  }
}
