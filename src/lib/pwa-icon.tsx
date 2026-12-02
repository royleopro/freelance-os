/*
 * Icône de l'app (manifest, Dock, écran d'accueil). Générée en code : aucun binaire versionné.
 * ImageResponse n'accepte pas les variables CSS : les couleurs viennent de cette constante, reprise
 * des tokens réels de src/app/globals.css (thème dark).
 */
export const PWA_COULEURS = {
  /** --background du thème dark : var(--neutral-950) = oklch(14.5% 0 0) */
  fond: "#0a0a0a",
  /** --primary du thème dark : var(--brand-500) */
  marque: "#5cfa75",
} as const;

/**
 * Monogramme « F » sur fond sombre. `maskable` : contenu dans la zone de sécurité centrale (80 %),
 * le fond couvre tout le carré pour les masques d'icône d'Android et du Dock.
 */
export function IconeFreelance({ taille, maskable = false }: { taille: number; maskable?: boolean }) {
  const corps = maskable ? taille * 0.8 : taille;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: PWA_COULEURS.fond,
        color: PWA_COULEURS.marque,
        fontSize: Math.round(corps * 0.62),
        fontWeight: 700,
        fontFamily: "sans-serif",
        letterSpacing: -Math.round(corps * 0.02),
        lineHeight: 1,
      }}
    >
      F
    </div>
  );
}
