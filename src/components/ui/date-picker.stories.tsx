import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DatePicker } from "./date-picker";

const meta = {
  title: "UI/DatePicker",
  component: DatePicker,
  decorators: [(Story) => <div className="max-w-xs"><Story /></div>],
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true, defaultValue: "2026-10-10" } };
export const Invalid: Story = { args: { "aria-invalid": true, defaultValue: "2026-02-30" } };
