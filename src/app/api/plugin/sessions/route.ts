import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/plugin-api/supabase-admin";
import { minutesToDecimalHours } from "@/lib/plugin-api/duree";
import {
  badRequest,
  isUuid,
  isValidDate,
  isValidEtiquette,
  requirePluginAuth,
  serverError,
  todayParis,
} from "@/lib/plugin-api/http";

export const dynamic = "force-dynamic";

/**
 * POST /api/plugin/sessions
 * Body : { projet_id, date?, duree_min, etiquette?, facturable? } → { id }
 * Insertion identique à celle du plugin actuel (colonnes de sessions_heures),
 * la durée étant convertie en heures décimales.
 */
export async function POST(request: Request) {
  const denied = requirePluginAuth(request);
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return badRequest("JSON invalide");
  }

  const { projet_id, date = todayParis(), duree_min, etiquette = "projet", facturable = true } = body;

  if (!isUuid(projet_id)) return badRequest("projet_id invalide");
  if (typeof date !== "string" || !isValidDate(date)) return badRequest("date invalide (YYYY-MM-DD)");
  if (!Number.isInteger(duree_min) || (duree_min as number) < 1) {
    return badRequest("duree_min doit être un entier ≥ 1");
  }
  if (!isValidEtiquette(etiquette)) return badRequest("etiquette inconnue");
  if (typeof facturable !== "boolean") return badRequest("facturable doit être un booléen");

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("sessions_heures")
      .insert({
        projet_id,
        date,
        duree: minutesToDecimalHours(duree_min as number),
        etiquette,
        facturable,
      })
      .select("id")
      .single();

    if (error) return serverError(error.message);
    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Erreur serveur");
  }
}
