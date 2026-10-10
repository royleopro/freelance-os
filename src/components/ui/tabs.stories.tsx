import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const meta = {
  title: "UI/Tabs",
  component: Tabs,
  args: { defaultValue: "heures" },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="heures" className="w-96">
      <TabsList>
        <TabsTrigger value="heures">Heures</TabsTrigger>
        <TabsTrigger value="devis">Devis</TabsTrigger>
        <TabsTrigger value="factures">Factures</TabsTrigger>
      </TabsList>
      <TabsContent value="heures" className="pt-3 text-sm">Sessions de la semaine.</TabsContent>
      <TabsContent value="devis" className="pt-3 text-sm">Devis en cours.</TabsContent>
      <TabsContent value="factures" className="pt-3 text-sm">Factures à encaisser.</TabsContent>
    </Tabs>
  ),
};

export const Line: Story = {
  render: () => (
    <Tabs defaultValue="semaine" className="w-96">
      <TabsList variant="line">
        <TabsTrigger value="semaine">Semaine</TabsTrigger>
        <TabsTrigger value="mois">Mois</TabsTrigger>
        <TabsTrigger value="annee">Année</TabsTrigger>
      </TabsList>
      <TabsContent value="semaine" className="pt-3 text-sm">Vue hebdomadaire.</TabsContent>
      <TabsContent value="mois" className="pt-3 text-sm">Vue mensuelle.</TabsContent>
      <TabsContent value="annee" className="pt-3 text-sm">Vue annuelle.</TabsContent>
    </Tabs>
  ),
};

export const Vertical: Story = {
  render: () => (
    <Tabs defaultValue="profil" orientation="vertical" className="w-96">
      <TabsList>
        <TabsTrigger value="profil">Profil</TabsTrigger>
        <TabsTrigger value="taux">Taux</TabsTrigger>
      </TabsList>
      <TabsContent value="profil" className="text-sm">Nom, adresse, SIRET.</TabsContent>
      <TabsContent value="taux" className="text-sm">Taux URSSAF et impôts.</TabsContent>
    </Tabs>
  ),
};
