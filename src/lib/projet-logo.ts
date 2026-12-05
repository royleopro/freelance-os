/**
 * Logo d'un projet. Fichier dans le bucket public `projet-logos` (supabase/20261205-projet-logo.sql).
 * La colonne projets.logo_path stocke le chemin dans le bucket ; null = pas de logo.
 */
export const PROJET_LOGO_BUCKET = "projet-logos";

/** Taille maximale d'un logo importé : 1 Mo. */
export const LOGO_TAILLE_MAX = 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export const LOGO_TYPES_ACCEPTES = Object.keys(EXTENSIONS);

/** Extension de fichier pour un logo, ou null si le format n'est pas accepté. */
export function extensionLogo(fichier: File): string | null {
  return EXTENSIONS[fichier.type] ?? null;
}

/** URL publique d'un logo à partir de son chemin dans le bucket. */
export function urlLogoProjet(logoPath: string | null | undefined): string | null {
  if (!logoPath) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PROJET_LOGO_BUCKET}/${logoPath}`;
}
