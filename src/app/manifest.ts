import type { MetadataRoute } from "next";
import { PWA_COULEURS } from "@/lib/pwa-icon";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Freelance OS",
    short_name: "Freelance OS",
    description: "Outil de gestion freelance : projets, devis, heures, trésorerie et calendrier.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "fr",
    background_color: PWA_COULEURS.fond,
    theme_color: PWA_COULEURS.fond,
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512?maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
