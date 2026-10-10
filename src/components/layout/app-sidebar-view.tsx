"use client";

import Link from "next/link";
import { LogOut, type LucideIcon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export type AppNavItem = { title: string; href: string; icon: LucideIcon };

/** Barre latérale de l'application, sans routeur ni client Supabase. */
export function AppSidebarView({
  items,
  pathname,
  onSignOut,
  version = "v0.1.0",
}: {
  items: AppNavItem[];
  pathname: string;
  onSignOut: () => void;
  version?: string;
}) {
  return (
    <Sidebar>
      <SidebarHeader className="border-b border-[var(--border)] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-accent text-[var(--background)] text-sm font-bold">
            F
          </div>
          <span className="font-heading font-semibold text-sm tracking-tight">Freelance OS</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {items.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={isActive}
                      className={
                        isActive
                          ? "bg-emerald-500/10 text-brand-accent font-medium"
                          : "text-brand-muted hover:bg-white/5 hover:text-white"
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-[var(--border)] p-4">
        <button
          onClick={onSignOut}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-brand-muted transition hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>Se déconnecter</span>
        </button>
        <p className="text-xs text-brand-muted mt-2">{version}</p>
      </SidebarFooter>
    </Sidebar>
  );
}
