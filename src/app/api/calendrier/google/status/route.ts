import { NextResponse } from "next/server";
import { clientGoogle, estExpire, ErreurGoogle } from "@/lib/google-calendrier-serveur";

/** Dit si Google Agenda est connecté et utilisable. Une seule requête légère vers Google. */
export async function GET() {
  try {
    const cal = await clientGoogle();
    await cal.calendars.get({ calendarId: "primary" });
    return NextResponse.json({ connecte: true });
  } catch (e) {
    if (e instanceof ErreurGoogle && e.raison === "non_connecte") {
      return NextResponse.json({ connecte: false, raison: "non_connecte" });
    }
    if (e instanceof ErreurGoogle || estExpire(e)) {
      return NextResponse.json({ connecte: false, raison: "expire" });
    }
    console.error("Calendrier Google (statut) :", e);
    return NextResponse.json({ connecte: false, raison: "erreur" });
  }
}
