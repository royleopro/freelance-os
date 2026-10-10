import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { toast } from "sonner";
import { Toaster } from "./sonner";
import { Button } from "./button";

const meta = {
  title: "UI/Sonner",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <>
      <Toaster />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => toast("Session enregistrée")}>Neutre</Button>
        <Button variant="outline" onClick={() => toast.success("Facture envoyée")}>Succès</Button>
        <Button variant="outline" onClick={() => toast.warning("Échéance dans 2 jours")}>Attention</Button>
        <Button variant="outline" onClick={() => toast.error("Enregistrement impossible")}>Erreur</Button>
      </div>
    </>
  ),
};
