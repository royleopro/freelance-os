import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

const meta = {
  title: "UI/Select",
  component: SelectTrigger,
} satisfies Meta<typeof SelectTrigger>;

export default meta;
type Story = StoryObj<typeof meta>;

const OPTIONS = (
  <SelectContent>
    <SelectItem value="fr">France</SelectItem>
    <SelectItem value="be">Belgique</SelectItem>
    <SelectItem value="ch">Suisse</SelectItem>
  </SelectContent>
);

export const Default: Story = {
  render: () => (
    <div className="w-64">
      <Select defaultValue="fr">
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        {OPTIONS}
      </Select>
    </div>
  ),
};

export const Small: Story = {
  render: () => (
    <div className="w-64">
      <Select defaultValue="fr">
        <SelectTrigger size="sm" className="w-full">
          <SelectValue />
        </SelectTrigger>
        {OPTIONS}
      </Select>
    </div>
  ),
};

export const Placeholder: Story = {
  render: () => (
    <div className="w-64">
      <Select>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Choisir une option" />
        </SelectTrigger>
        {OPTIONS}
      </Select>
    </div>
  ),
};
