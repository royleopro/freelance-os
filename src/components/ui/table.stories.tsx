import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";
import { Badge } from "./badge";

const meta = {
  title: "UI/Table",
  tags: ["autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const rows = [
  { client: "Atelier Lumen", projet: "Refonte site", statut: "Payé", montant: "3 200 €" },
  { client: "Studio Brume", projet: "Identité visuelle", statut: "En attente", montant: "1 450 €" },
  { client: "Maison Oda", projet: "Design system", statut: "En retard", montant: "2 900 €" },
];

export const Default: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Client</TableHead>
          <TableHead>Projet</TableHead>
          <TableHead>Statut</TableHead>
          <TableHead className="text-right">Montant</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.client}>
            <TableCell>{r.client}</TableCell>
            <TableCell>{r.projet}</TableCell>
            <TableCell>
              <Badge variant={r.statut === "En retard" ? "destructive" : "outline"}>{r.statut}</Badge>
            </TableCell>
            <TableCell className="text-right tabular-nums">{r.montant}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};
