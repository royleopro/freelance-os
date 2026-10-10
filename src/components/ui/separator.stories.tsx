import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Separator } from "./separator";

const meta = {
  title: "UI/Separator",
  component: Separator,
  tags: ["autodocs"],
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
