import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/plugin-api/supabase-admin";
import { minutesToDecimalHours } from "@/lib/plugin-api/duree";
import {
  badRequest,
  isUuid,
  isValidEtiquette,
  requirePluginAuth,
  serverError,
} from "@/lib/plugin-api/http";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * PATCH /api/plugin/sessions/:id
 * Body (champs optionnels) : { projet_id?, duree_min?, etiquette?, facturable? }
 */
export async function PATCH(request: Request, { params }: Ctx) {
  const denied = requirePluginAuth(request);
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return badRequest("id invalide");

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return badRequest("JSON invalide");
  }

  const update: Record<string, unknown> = {};
  if (body.projet_id !== undefined) {
    if (!isUuid(body.projet_id)) return badRequest("projet_id invalide");
    update.projet_id = body.projet_id;
  }
  if (body.duree_min !== undefined) {
    if (!Number.isInteger(body.duree_min) || (body.duree_min as number) < 1) {
      return badRequest("duree_min doit être un entier ≥ 1");
    }
    update.duree = minutesToDecimalHours(body.duree_min as number);
  }
  if (body.etiquette !== undefined) {
    if (!isValidEtiquette(body.etiquette)) return badRequest("etiquette inconnue");
    update.etiquette = body.etiquette;
  }
  if (body.facturable !== undefined) {
    if (typeof body.facturable !== "boolean") return badRequest("facturable doit être un booléen");
    update.facturable = body.facturable;
  }
  if (Object.keys(update).length === 0) return badRequest("Aucun champ à modifier");

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("sessions_heures")
      .update(update)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) return serverError(error.message);
    if (!data) return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
    return NextResponse.json({ id: data.id });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Erreur serveur");
  }
}

/** DELETE /api/plugin/sessions/:id — sert aussi à « Annuler ». */
export async function DELETE(request: Request, { params }: Ctx) {
  const denied = requirePluginAuth(request);
  if (denied) return denied;

  const { id } = await params;
  if (!isUuid(id)) return badRequest("id invalide");

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("sessions_heures")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) return serverError(error.message);
    if (!data) return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
    return NextResponse.json({ id: data.id });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Erreur serveur");
  }
}
