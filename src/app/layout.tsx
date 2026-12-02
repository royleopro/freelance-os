import type { Metadata, Viewport } from "next";
import { PWA_COULEURS } from "@/lib/pwa-icon";
import { Geist_Mono, Work_Sans } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { NextAuthProvider } from "@/components/session-provider";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Freelance OS",
  description: "Outil de gestion freelance personnel",
  applicationName: "Freelance OS",
  appleWebApp: {
    capable: true,
    title: "Freelance OS",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: PWA_COULEURS.fond,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistMono.variable} ${workSans.variable} h-full antialiased`}
    >
      <head>
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-full">
        <NextAuthProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </NextAuthProvider>
        {/* Sur mobile, les toasts passent au-dessus de la barre de navigation du bas */}
        <Toaster
          position="bottom-right"
          richColors
          mobileOffset={{ bottom: "5.5rem", left: "1rem", right: "1rem" }}
        />
      </body>
    </html>
  );
}
