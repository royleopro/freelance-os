import {
  Clock,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ChartColumn,
  Settings,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/*
 * Navigation plate (lot 1, maquette dashboard.html) : pas de titres de section.
 * Statistiques et Trésorerie pointent encore sur les anciennes routes :
 * /rapport (lot 8) et /abonnements (lot 6) changeront à ces lots.
 */
export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projets", href: "/projets", icon: FolderKanban },
  { label: "Devis", href: "/devis", icon: FileText },
  { label: "Statistiques", href: "/rapport", icon: ChartColumn },
  { label: "Heures", href: "/heures", icon: Clock },
  { label: "Trésorerie", href: "/abonnements", icon: Wallet },
  { label: "Objectifs", href: "/objectifs", icon: Target },
];

export const SETTINGS_ITEM: NavItem = {
  label: "Paramètres",
  href: "/parametres",
  icon: Settings,
};

/** Entrées de la barre du bas sur mobile (la 5e, « Plus », ouvre le menu complet). */
export const BOTTOM_NAV_HREFS = ["/dashboard", "/projets", "/heures", "/abonnements"];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
