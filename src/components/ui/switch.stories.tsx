import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Switch } from "./switch";
import { Label } from "./label";

const meta = {
  title: "UI/Switch",
  component: Switch,
  tags: ["autodocs"],
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Switch id="sw-off" />
      <Label htmlFor="sw-off">Mode privé</Label>
    </div>
  ),
};
export const On: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Switch id="sw-on" defaultChecked />
      <Label htmlFor="sw-on">Mode privé</Label>
    </div>
  ),
};
