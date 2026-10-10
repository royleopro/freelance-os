import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LayoutDashboard, FolderKanban, Clock, CheckSquare, Settings } from "lucide-react";
import { AppSidebarView } from "./app-sidebar-view";
import { SidebarProvider } from "@/components/ui/sidebar";

const GROUPS = [
  { items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard }] },
  {
    label: "Aujourd'hui",
    items: [
      { title: "Tâches", href: "/taches", icon: CheckSquare },
      { title: "Heures", href: "/heures", icon: Clock },
    ],
  },
  {
    label: "Activité",
    items: [{ title: "Projets", href: "/projets", icon: FolderKanban }],
  },
];

const FOOTER_ITEMS = [{ title: "Paramètres", href: "/parametres", icon: Settings }];

const meta = {
  title: "Layout/AppSidebar",
  component: AppSidebarView,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="h-[560px] w-full">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  args: { groups: GROUPS, footerItems: FOOTER_ITEMS, pathname: "/projets", onSignOut: () => {} },
} satisfies Meta<typeof AppSidebarView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OnDashboard: Story = { args: { pathname: "/dashboard" } };
