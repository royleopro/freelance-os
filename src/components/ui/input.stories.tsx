import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Input } from "./input";

const meta = {
  title: "UI/Input",
  component: Input,
  args: { placeholder: "Nom du client", disabled: false },
  decorators: [(Story) => <div className="w-64"><Story /></div>],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Email: Story = { args: { type: "email", placeholder: "contact@exemple.fr" } };
export const Disabled: Story = { args: { disabled: true, value: "Verrouillé" } };
export const Invalid: Story = { args: { "aria-invalid": true, defaultValue: "Adresse invalide" } };
