import { NextResponse } from "next/server";
import { ETIQUETTES } from "@/lib/etiquettes";
import { getSupabaseAdmin } from "@/lib/plugin-api/supabase-admin";
import { decimalHoursToMinutes } from "@/lib/plugin-api/duree";
import {
  badRequest,
  isValidDate,
  requirePluginAuth,
  serverError,
  todayParis,
} from "@/lib/plugin-api/http";

export const dynamic = "force-dynamic";

/** GET /api/plugin/bootstrap?date=YYYY-MM-DD → projets, étiquettes et sessions du jour. */
export async function GET(request: Request) {
  const denied = requirePluginAuth(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? todayParis();
  if (!isValidDate(date)) return badRequest("Paramètre date invalide (YYYY-MM-DD)");

  try {
    const sb = getSupabaseAdmin();

    // Mêmes filtres que le plugin actuel (TimerView.jsx : loadProjects).
    const [projetsRes, sessionsRes] = await Promise.all([
      sb
        .from("projets")
        .select("id, nom, type")
        .in("type", ["client", "interne"])
        .in("statut", ["en_cours", "prospection"])
        .order("nom"),
      sb
        .from("sessions_heures")
        .select("id, projet_id, date, duree, etiquette, facturable")
        .eq("date", date)
        .order("created_at", { ascending: true }),
    ]);

    if (projetsRes.error) return serverError(projetsRes.error.message);
    if (sessionsRes.error) return serverError(sessionsRes.error.message);

    return NextResponse.json({
      projects: projetsRes.data ?? [],
      tags: [...ETIQUETTES],
      sessions: (sessionsRes.data ?? []).map((s) => ({
        id: s.id,
        projet_id: s.projet_id,
        date: s.date,
        duree_min: decimalHoursToMinutes(Number(s.duree)),
        etiquette: s.etiquette,
        facturable: s.facturable,
      })),
    });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Erreur serveur");
  }
}
