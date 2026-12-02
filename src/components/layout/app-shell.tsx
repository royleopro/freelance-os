"use client";

import { createContext, useContext, useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { MobileNav } from "./mobile-nav";

interface AppShellContextValue {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

const AppShellContext = createContext<AppShellContextValue>({
  sidebarOpen: true,
  toggleSidebar: () => {},
});

/** État de la sidebar de bureau (ouverte / masquée), lu par le header de page. */
export function useAppShell() {
  return useContext(AppShellContext);
}

/**
 * Coque de l'application : sidebar en verre (bureau), barre du bas + menu « Plus » (mobile),
 * halo lumineux derrière le contenu. Les pages ajoutent leur <PageHeader /> en premier enfant.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <AppShellContext.Provider
      value={{ sidebarOpen, toggleSidebar: () => setSidebarOpen((open) => !open) }}
    >
      <div className="relative isolate min-h-dvh bg-background text-foreground">
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-40 left-[18%] size-160 rounded-full bg-glow/40 opacity-60 blur-3xl" />
          <div className="absolute -right-30 -bottom-60 size-180 rounded-full bg-glow/30 opacity-50 blur-3xl" />
        </div>

        <div className="relative z-10 flex min-h-dvh">
          {sidebarOpen && <AppSidebar />}
          <main className="min-w-0 flex-1 px-6 pt-5 pb-8 max-desk:px-4 max-desk:pb-28">
            {children}
          </main>
        </div>

        <MobileNav />
      </div>
    </AppShellContext.Provider>
  );
}
