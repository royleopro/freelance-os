import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "./avatar";

const meta = {
  title: "UI/Avatar",
  component: Avatar,
  argTypes: { size: { control: "select", options: ["default", "sm", "lg"] } },
} satisfies Meta<typeof Avatar>;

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

export const Groupe: Story = {
  render: () => (
    <AvatarGroup>
      <Avatar><AvatarFallback>LR</AvatarFallback></Avatar>
      <Avatar><AvatarFallback>MO</AvatarFallback></Avatar>
      <Avatar><AvatarFallback>JD</AvatarFallback></Avatar>
      <AvatarGroupCount>+3</AvatarGroupCount>
    </AvatarGroup>
  ),
};
