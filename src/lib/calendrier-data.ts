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
  couleur: string | null;
}

/** Projets proposables dans le calendrier. Les projets internes ne sont pas partageables mais restent planifiables. */
export async function chargerProjets(): Promise<ProjetCalendrier[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projets")
    .select("id, nom, client, type, statut, dispo_token, couleur")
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

export async function synchroniserGoogle(): Promise<{ crees: number; misesAJour: number; supprimes: number }> {
  const r = await fetch("/api/calendrier/google/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!r.ok) throw new Error(`Google ${r.status}`);
  return r.json();
}

// ── Jours à placer (§2 bis) ──

import type { EngagementMois } from "@/lib/calendrier";

export interface Engagement {
  id: string;
  projet_id: string;
  devis_id: string | null;
  source: "devis" | "manuel";
  mois_debut: string;
  mois_fin: string;
  total_jours: number;
}

export async function chargerEngagements(): Promise<{ engagements: Engagement[]; lignes: EngagementMois[] }> {
  const supabase = createClient();
  const [eRes, mRes] = await Promise.all([
    supabase.from("calendrier_engagements").select("*").order("mois_debut"),
    supabase.from("calendrier_engagements_mois").select("engagement_id, projet_id, mois, jours"),
  ]);
  if (eRes.error) throw eRes.error;
  if (mRes.error) throw mRes.error;
  return {
    engagements: (eRes.data as Engagement[]) ?? [],
    lignes: ((mRes.data as { engagement_id: string; projet_id: string; mois: string; jours: number }[]) ?? []).map((l) => ({
      engagement_id: l.engagement_id,
      projet_id: l.projet_id,
      mois: l.mois,
      jours: Number(l.jours),
    })),
  };
}

export interface SaisieEngagement {
  id?: string;
  projet_id: string;
  devis_id: string | null;
  source: "devis" | "manuel";
  mois_debut: string;
  mois_fin: string;
  repartition: { mois: string; jours: number }[];
}

/** Crée ou modifie un engagement. Refuse un chevauchement de mois avec un autre engagement du même projet. */
export async function sauverEngagement(saisie: SaisieEngagement, existants: Engagement[]): Promise<string | null> {
  const total = saisie.repartition.reduce((s, r) => s + r.jours, 0);
  const autre = existants.find(
    (e) =>
      e.projet_id === saisie.projet_id &&
      e.id !== saisie.id &&
      e.mois_debut <= saisie.mois_fin &&
      saisie.mois_debut <= e.mois_fin
  );
  if (autre) {
    return `Ce projet a déjà des jours à placer sur ces mois (${autre.source === "devis" ? "devis" : "saisie manuelle"}, ${autre.total_jours} j).`;
  }
  const supabase = createClient();
  const valeurs = {
    projet_id: saisie.projet_id,
    devis_id: saisie.devis_id,
    source: saisie.source,
    mois_debut: saisie.mois_debut,
    mois_fin: saisie.mois_fin,
    total_jours: total,
    updated_at: new Date().toISOString(),
  };
  let id = saisie.id;
  if (id) {
    const { error } = await supabase.from("calendrier_engagements").update(valeurs).eq("id", id);
    if (error) return "Impossible de modifier cet engagement.";
    const { error: errSuppr } = await supabase.from("calendrier_engagements_mois").delete().eq("engagement_id", id);
    if (errSuppr) return "Impossible de mettre à jour la répartition.";
  } else {
    const { data, error } = await supabase.from("calendrier_engagements").insert(valeurs).select("id").single();
    if (error || !data) return "Impossible d'enregistrer cet engagement.";
    id = (data as { id: string }).id;
  }
  const { error: errMois } = await supabase.from("calendrier_engagements_mois").insert(
    saisie.repartition.map((r) => ({ engagement_id: id, projet_id: saisie.projet_id, mois: r.mois, jours: r.jours }))
  );
  if (errMois) return "Impossible d'enregistrer la répartition par mois.";
  return null;
}

export async function supprimerEngagement(id: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("calendrier_engagements").delete().eq("id", id);
  return error ? "Impossible de supprimer cet engagement." : null;
}

/** Projets proposés pour les jours à placer : en cours ou en prospection. */
export function projetPlacable(projet: { statut: ProjetStatut } | undefined): boolean {
  return !!projet && (projet.statut === "en_cours" || projet.statut === "prospection");
}
