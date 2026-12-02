// Accès serveur à Google Agenda pour le calendrier. Jamais importé côté navigateur.
// La connexion est celle de NextAuth (jeton dans la session chiffrée). Aucun jeton n'est stocké en base.
import { google } from "googleapis";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export type RaisonGoogle = "non_connecte" | "expire" | "erreur";

export class ErreurGoogle extends Error {
  constructor(public raison: RaisonGoogle) {
    super(raison);
  }
}

/** Vrai si Google refuse le jeton (expiré, révoqué ou permissions retirées). */
export function estExpire(e: unknown): boolean {
  const statut = (e as { code?: number; response?: { status?: number } })?.code ?? (e as { response?: { status?: number } })?.response?.status;
  return statut === 401 || statut === 403;
}

/** Client Google Agenda avec le jeton de l'utilisateur connecté. */
export async function clientGoogle() {
  const session = await getServerSession(authOptions);
  if (!session) throw new ErreurGoogle("non_connecte");
  const jeton = session.accessToken as string | undefined;
  if (!jeton) throw new ErreurGoogle("expire");
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: jeton });
  return google.calendar({ version: "v3", auth });
}

/** Réponse d'erreur homogène pour les routes du calendrier. */
export function reponseErreur(e: unknown) {
  if (e instanceof ErreurGoogle) {
    return NextResponse.json({ erreur: e.raison }, { status: e.raison === "erreur" ? 500 : 401 });
  }
  if (estExpire(e)) return NextResponse.json({ erreur: "expire" }, { status: 401 });
  console.error("Calendrier Google :", e);
  return NextResponse.json({ erreur: "erreur" }, { status: 500 });
}
