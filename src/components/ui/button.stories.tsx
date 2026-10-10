import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Zap } from "lucide-react";
import { Button } from "./button";

const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  args: { children: "Button", variant: "default", size: "default" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "default", "lg", "icon-xs", "icon-sm", "icon", "icon-lg"],
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Destructive: Story = { args: { variant: "destructive", children: "Supprimer" } };

export const WithIcon: Story = {
  args: { children: <><Zap /> Activer</> },
};

export const IconOnly: Story = {
  args: { size: "icon", variant: "outline", "aria-label": "Activer", children: <Zap /> },
};

export const Disabled: Story = { args: { disabled: true } };
