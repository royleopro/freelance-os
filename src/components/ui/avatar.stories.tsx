import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Avatar, AvatarFallback } from "./avatar";

const meta = {
  title: "UI/Avatar",
  tags: ["autodocs"],
  argTypes: { size: { control: "select", options: ["default", "sm", "lg"] } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <Avatar {...args}><AvatarFallback>LR</AvatarFallback></Avatar>
      <Avatar {...args}><AvatarFallback>MO</AvatarFallback></Avatar>
    </div>
  ),
};
