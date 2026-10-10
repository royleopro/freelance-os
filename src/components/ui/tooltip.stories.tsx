import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { Button } from "./button";
import { Zap } from "lucide-react";

const meta = {
  title: "UI/Tooltip",
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" size="icon" aria-label="Activer" />}>
        <Zap />
      </TooltipTrigger>
      <TooltipContent>Activer le mode focus</TooltipContent>
    </Tooltip>
  ),
};

export const Ouvert: Story = {
  render: () => (
    <Tooltip open>
      <TooltipTrigger render={<Button variant="outline" size="icon" aria-label="Activer" />}>
        <Zap />
      </TooltipTrigger>
      <TooltipContent>Activer le mode focus</TooltipContent>
    </Tooltip>
  ),
};
