"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, SETTINGS_ITEM, BOTTOM_NAV_HREFS, isActivePath, type NavItem } from "./nav";
import { ProfileBlock } from "./profile-block";

/**
 * Navigation mobile (≤ 860 px) : barre du bas + menu complet « Plus » en plein écran.
 * La barre reste visible ; « Plus » est allumé pendant que le menu est ouvert,
 * un second appui le referme.
 */
export function MobileNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const bottomItems = NAV_ITEMS.filter((item) => BOTTOM_NAV_HREFS.includes(item.href));

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu complet"
          className="fixed inset-0 z-40 flex flex-col bg-background/95 backdrop-blur-xl desk:hidden"
        >
          <div className="flex items-center justify-between px-4 pt-5 pb-3">
            <span className="font-heading text-lg font-semibold">Freelance OS</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Fermer le menu"
              className="flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav
            aria-label="Menu complet"
            className="flex flex-col gap-1 overflow-y-auto px-4 pb-6"
          >
            {[...NAV_ITEMS, SETTINGS_ITEM].map((item) => (
              <MenuLink
                key={item.href}
                item={item}
                active={isActivePath(pathname, item.href)}
                onNavigate={() => setMenuOpen(false)}
              />
            ))}
          </nav>

          <div className="mt-auto border-t border-border px-4 pt-3 pb-28">
            <ProfileBlock />
          </div>
        </div>
      )}

      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-50 hidden grid-cols-5 gap-0.5 border-t border-border bg-card/80 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] backdrop-blur-xl max-desk:grid"
      >
        {bottomItems.map((item) => {
          const active = isActivePath(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-lg text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active && "bg-primary/10 text-primary"
              )}
            >
              <Icon className="size-5.5" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          className={cn(
            "flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-lg text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            menuOpen && "bg-primary/10 text-primary"
          )}
        >
          <Ellipsis className="size-5.5" aria-hidden />
          <span>Plus</span>
        </button>
      </nav>
    </>
  );
}

function MenuLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-13 items-center gap-3 rounded-xl px-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-foreground hover:bg-secondary"
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      {item.label}
    </Link>
  );
}
