import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Check } from "lucide-react";
import { Badge } from "./badge";

const VARIANTS = ["default", "secondary", "outline", "success", "warning", "destructive"] as const;

const meta = {
  title: "UI/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: { children: "Badge", variant: "default" },
  argTypes: {
    variant: {
      control: "select",
      options: [...VARIANTS],
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Secondary: Story = { args: { variant: "secondary", children: "Secondaire" } };
export const Outline: Story = { args: { variant: "outline", children: "Brouillon" } };
export const Success: Story = { args: { variant: "success", children: "Payé" } };
export const Warning: Story = { args: { variant: "warning", children: "En attente" } };
export const Destructive: Story = { args: { variant: "destructive", children: "En retard" } };

export const WithIcon: Story = {
  args: { variant: "outline", children: <><Check />Payé</> },
};

export const AllVariants: Story = {
  render: () => (
    <div className="grid gap-3">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex items-center gap-3">
          <span className="w-24 text-xs text-muted-foreground">{variant}</span>
          <Badge variant={variant}>Badge</Badge>
          <Badge variant={variant}>
            <Check />
            Badge
          </Badge>
        </div>
      ))}
    </div>
  ),
};
