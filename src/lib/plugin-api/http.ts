import { NextResponse } from "next/server";
import { ETIQUETTES } from "@/lib/etiquettes";
import type { Etiquette } from "@/lib/types";
import { isAuthorizedPluginRequest } from "./auth";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function unauthorized() {
  return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function serverError(message: string) {
  return NextResponse.json({ error: message }, { status: 500 });
}

/** Vérifie le token ; renvoie une réponse 401 si absent ou invalide. */
export function requirePluginAuth(request: Request): NextResponse | null {
  return isAuthorizedPluginRequest(request) ? null : unauthorized();
}

/** Date du jour au format YYYY-MM-DD, fuseau Europe/Paris. */
export function todayParis(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(now);
}

export function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isValidEtiquette(value: unknown): value is Etiquette {
  return typeof value === "string" && (ETIQUETTES as string[]).includes(value);
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}
