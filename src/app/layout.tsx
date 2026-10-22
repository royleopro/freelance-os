import type { Metadata } from "next";
import { satoshi, workSans, bricolage, geistMono } from "./fonts";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { NextAuthProvider } from "@/components/session-provider";

export const metadata: Metadata = {
  title: "Freelance OS",
  description: "Outil de gestion freelance personnel",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistMono.variable} ${satoshi.variable} ${workSans.variable} ${bricolage.variable} h-full antialiased dark`}
    >
      <body className="h-full">
        <NextAuthProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </NextAuthProvider>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
