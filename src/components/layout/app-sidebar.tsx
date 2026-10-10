"use client";

import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  Clock,
  CalendarDays,
  CheckSquare,
  Target,
  Landmark,
  Calculator,
  FileBarChart,
  Settings,
  Share2,
  Palette,
} from "lucide-react";
import { AppSidebarView, type AppNavGroup } from "./app-sidebar-view";

const navGroups: AppNavGroup[] = [
  {
    items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Aujourd'hui",
    items: [
      { title: "Tâches", href: "/taches", icon: CheckSquare },
      { title: "Calendrier", href: "/calendrier", icon: CalendarDays },
      { title: "Heures", href: "/heures", icon: Clock },
    ],
  },
  {
    label: "Activité",
    items: [
      { title: "Projets", href: "/projets", icon: FolderKanban },
      { title: "Devis", href: "/devis", icon: FileText },
      { title: "LinkedIn", href: "/linkedin", icon: Share2 },
    ],
  },
  {
    label: "Finances",
    items: [
      { title: "Trésorerie", href: "/abonnements", icon: Landmark },
      { title: "Objectifs", href: "/objectifs", icon: Target },
      { title: "Simulateur", href: "/simulateur", icon: Calculator },
      { title: "Rapports", href: "/rapport", icon: FileBarChart },
    ],
  },
];

const footerItems = [
  { title: "Styleguide", href: "/styleguide", icon: Palette },
  { title: "Paramètres", href: "/parametres", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <AppSidebarView
      groups={navGroups}
      footerItems={footerItems}
      pathname={pathname}
      onSignOut={handleSignOut}
    />
  );
}
