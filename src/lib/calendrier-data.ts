// Accès aux données du calendrier depuis le navigateur (session connectée, politiques de 20261203-calendrier-acces.sql).
import { createClient } from "@/lib/supabase/client";
import type { Conge, JourCalendrier } from "@/lib/calendrier";
import type { ProjetStatut, ProjetType } from "@/lib/types";

export interface ProjetCalendrier {
  id: string;
  nom: string;
  client: string;
  type: ProjetType;
  statut: ProjetStatut;
  dispo_token: string | null;
}

/** Projets proposables dans le calendrier. Les projets internes ne sont pas partageables mais restent planifiables. */
export async function chargerProjets(): Promise<ProjetCalendrier[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projets")
    .select("id, nom, client, type, statut, dispo_token")
    .order("nom");
  if (error) throw error;
  return (data as ProjetCalendrier[]) ?? [];
}

/** Jours et congés qui touchent la période [debut, fin]. */
export async function chargerPeriode(debut: string, fin: string): Promise<{ jours: JourCalendrier[]; conges: Conge[] }> {
  const supabase = createClient();
  const [joursRes, congesRes] = await Promise.all([
    supabase.from("calendrier_jours").select("*").gte("date", debut).lte("date", fin).order("date"),
    supabase
      .from("calendrier_conges")
      .select("*")
      .lte("date_debut", fin)
      .gte("date_fin", debut)
      .order("date_debut"),
  ]);
  if (joursRes.error) throw joursRes.error;
  if (congesRes.error) throw congesRes.error;
  return {
    jours: (joursRes.data as JourCalendrier[]) ?? [],
    conges: (congesRes.data as Conge[]) ?? [],
  };
}

// ── Google Agenda (phase B) : appels aux routes serveur /api/calendrier/google/* ──

export type RaisonGoogle = "non_connecte" | "expire" | "erreur";

export interface EtatGoogle {
  connecte: boolean;
  raison?: RaisonGoogle;
}

export interface EvenementGoogle {
  id: string;
  date: string;
  heure: string | null;
  titre: string;
}

export async function etatGoogle(): Promise<EtatGoogle> {
  const r = await fetch("/api/calendrier/google/status", { cache: "no-store" });
  if (!r.ok) return { connecte: false, raison: "erreur" };
  return (await r.json()) as EtatGoogle;
}

export async function evenementsGoogle(debut: string, fin: string): Promise<EvenementGoogle[]> {
  const r = await fetch(`/api/calendrier/google/events?debut=${debut}&fin=${fin}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`Google ${r.status}`);
  return ((await r.json()) as { evenements: EvenementGoogle[] }).evenements;
}

export async function synchroniserGoogle(debut: string, fin: string): Promise<{ crees: number; misesAJour: number; supprimes: number }> {
  const r = await fetch("/api/calendrier/google/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ debut, fin }),
  });
  if (!r.ok) throw new Error(`Google ${r.status}`);
  return r.json();
}
