import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase côté serveur pour les routes /api/plugin/*.
 * Ces routes n'ont pas de session utilisateur (le plugin s'authentifie par token),
 * donc elles utilisent la clé service_role, qui reste côté serveur (Vercel) et
 * ne doit jamais partir dans le .app du plugin.
 */
let client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase non configuré côté serveur (SUPABASE_SERVICE_ROLE_KEY manquante)");
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
