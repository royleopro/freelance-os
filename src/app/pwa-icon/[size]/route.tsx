import { ImageResponse } from "next/og";
import { IconeFreelance } from "@/lib/pwa-icon";

const TAILLES = new Set([192, 512]);

/** PNG de l'icône PWA : /pwa-icon/192, /pwa-icon/512, et /pwa-icon/512?maskable=1 (variante maskable). */
export async function GET(request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const taille = Number(size);
  if (!TAILLES.has(taille)) return new Response("Taille non prise en charge", { status: 404 });
  const maskable = new URL(request.url).searchParams.get("maskable") === "1";
  return new ImageResponse(<IconeFreelance taille={taille} maskable={maskable} />, {
    width: taille,
    height: taille,
  });
}
