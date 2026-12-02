import { NextResponse, type NextRequest } from "next/server";
import { ajouterJours } from "@/lib/calendrier";
import { clientGoogle, reponseErreur } from "@/lib/google-calendrier-serveur";

/**
 * Événements Google de la période (affichage informatif : ne bloque rien).
 * Les événements créés par Freelance OS sont exclus.
 */
export async function GET(request: NextRequest) {
  const debut = request.nextUrl.searchParams.get("debut");
  const fin = request.nextUrl.searchParams.get("fin");
  if (!debut || !fin || fin < debut) {
    return NextResponse.json({ erreur: "parametres" }, { status: 400 });
  }
  try {
    const cal = await clientGoogle();
    // Marge d'un jour de chaque côté : le filtrage final se fait sur la date en heure de Paris.
    const res = await cal.events.list({
      calendarId: "primary",
      timeMin: `${ajouterJours(debut, -1)}T00:00:00Z`,
      timeMax: `${ajouterJours(fin, 2)}T00:00:00Z`,
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 500,
    });

    const evenements = (res.data.items ?? [])
      .filter((e) => e.status !== "cancelled" && e.start && !e.extendedProperties?.private?.freelanceOs && !e.extendedProperties?.private?.freelanceOsEntryId)
      .map((e) => {
        const journee = !!e.start?.date;
        const date = journee
          ? e.start!.date!
          : new Date(e.start!.dateTime!).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
        const heure = journee
          ? null
          : new Date(e.start!.dateTime!).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
        return { id: e.id ?? "", date, heure, titre: e.summary ?? "(sans titre)" };
      })
      .filter((e) => e.date >= debut && e.date <= fin);

    return NextResponse.json({ evenements });
  } catch (e) {
    return reponseErreur(e);
  }
}
