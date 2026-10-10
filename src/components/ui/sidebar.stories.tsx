import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LayoutDashboard, FolderKanban, Clock, Settings } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "./sidebar";

const ITEMS = [
  { title: "Dashboard", icon: LayoutDashboard, active: true },
  { title: "Projets", icon: FolderKanban, active: false },
  { title: "Heures", icon: Clock, active: false },
  { title: "Paramètres", icon: Settings, active: false },
];

function Nav({ collapsible }: { collapsible: "offcanvas" | "icon" }) {
  return (
    <SidebarProvider>
      <Sidebar collapsible={collapsible}>
        <SidebarHeader className="px-4 py-3 text-sm font-semibold">Freelance OS</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {ITEMS.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton isActive={item.active} tooltip={item.title}>
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="px-4 py-3 text-xs text-muted-foreground">v0.1.0</SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="p-4">
          <SidebarTrigger />
          <p className="mt-4 text-sm text-muted-foreground">Contenu de la page</p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

const meta = {
  title: "UI/Sidebar",
  component: Sidebar,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="h-[480px] w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <Nav collapsible="offcanvas" />,
};

export const Collapsible: Story = {
  render: () => <Nav collapsible="icon" />,
};
