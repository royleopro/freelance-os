import localFont from "next/font/local";
import { Bricolage_Grotesque, Geist_Mono, Work_Sans } from "next/font/google";

export const satoshi = localFont({
  src: [
    { path: "./fonts/Satoshi-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Satoshi-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Satoshi-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-satoshi",
});

export const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
});

export const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Classes à poser sur <html> : les variables `--font-*` doivent exister sur :root. */
export const fontClassNames = [satoshi, workSans, bricolage, geistMono]
  .map((f) => f.variable)
  .join(" ")
  .split(" ");
