import localFont from "next/font/local";
import { Anton, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";

export const satoshi = localFont({
  src: [
    { path: "./fonts/Satoshi-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Satoshi-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Satoshi-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-satoshi",
});

export const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

export const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Classes à poser sur <html> : les variables `--font-*` doivent exister sur :root. */
export const fontClassNames = [satoshi, plusJakarta, anton, geistMono]
  .map((f) => f.variable)
  .join(" ")
  .split(" ");
