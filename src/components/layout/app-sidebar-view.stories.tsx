import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LayoutDashboard, FolderKanban, Clock, Settings } from "lucide-react";
import { AppSidebarView } from "./app-sidebar-view";
import { SidebarProvider } from "@/components/ui/sidebar";

const ITEMS = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Projets", href: "/projets", icon: FolderKanban },
  { title: "Heures", href: "/heures", icon: Clock },
  { title: "Paramètres", href: "/parametres", icon: Settings },
];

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
  args: { items: ITEMS, pathname: "/projets", onSignOut: () => {} },
} satisfies Meta<typeof AppSidebarView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OnDashboard: Story = { args: { pathname: "/dashboard" } };
