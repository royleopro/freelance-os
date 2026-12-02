import { ImageResponse } from "next/og";
import { IconeFreelance } from "@/lib/pwa-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<IconeFreelance taille={180} />, { ...size });
}
