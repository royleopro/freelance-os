import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Separator } from "./separator";

const meta = {
  title: "UI/Separator",
  component: Separator,
  decorators: [(Story) => <div className="w-80"><Story /></div>],
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: () => (
    <div className="space-y-3 text-sm">
      <p>Au-dessus</p>
      <Separator />
      <p>En dessous</p>
    </div>
  ),
};

export const Vertical: Story = {
  render: () => (
    <div className="flex h-6 items-center gap-3 text-sm">
      <span>Projets</span>
      <Separator orientation="vertical" />
      <span>Devis</span>
    </div>
  ),
};
