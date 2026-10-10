import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Textarea } from "./textarea";

const meta = {
  title: "UI/Textarea",
  component: Textarea,
  args: { placeholder: "Notes…", rows: 3 },
  decorators: [(Story) => <div className="w-64"><Story /></div>],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true, value: "Lecture seule" } };
export const Invalid: Story = { args: { "aria-invalid": true, defaultValue: "Ce champ est obligatoire" } };
