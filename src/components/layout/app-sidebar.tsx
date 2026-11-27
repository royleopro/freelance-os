"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, SETTINGS_ITEM, isActivePath, type NavItem } from "./nav";
import { ProfileBlock } from "./profile-block";

export function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-foreground hover:bg-secondary"
      )}
    >
      <Icon className="size-4.5 shrink-0" aria-hidden />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

/** Sidebar de bureau : verre, liste plate, Paramètres et profil en bas. */
export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-55 shrink-0 flex-col overflow-y-auto border-r border-border bg-sidebar/50 backdrop-blur-xl desk:flex">
      <div className="border-b border-border px-5 py-5">
        <span className="font-heading text-base font-semibold tracking-tight">
          Freelance OS
        </span>
      </div>

      <nav aria-label="Navigation principale" className="flex flex-1 flex-col gap-0.5 p-2.5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={isActivePath(pathname, item.href)}
          />
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-border p-2.5">
        <NavLink item={SETTINGS_ITEM} active={isActivePath(pathname, SETTINGS_ITEM.href)} />
        <ProfileBlock />
      </div>
    </aside>
  );
}
