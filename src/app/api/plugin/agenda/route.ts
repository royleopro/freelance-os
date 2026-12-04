import { NextResponse } from "next/server";
import { requirePluginAuth, todayParis } from "@/lib/plugin-api/http";
import { nextWorkday } from "@/lib/plugin-api/agenda";

export const dynamic = "force-dynamic";

/**
 * GET /api/plugin/agenda
 * Pas encore de connexion Google utilisable côté serveur pour le plugin : la connexion
 * NextAuth vit dans le cookie de session du navigateur. Tant qu'une source de token
 * n'est pas validée par Léo, la route renvoie `connected:false` (voir NOTCH.md §2.1).
 */
export async function GET(request: Request) {
  const denied = requirePluginAuth(request);
  if (denied) return denied;

  const today = todayParis();
  return NextResponse.json({
    connected: false,
    today: [],
    next: { date: nextWorkday(today), events: [] },
  });
}
