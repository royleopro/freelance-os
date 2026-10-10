import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./sheet";
import { Button } from "./button";

const meta = {
  title: "UI/Sheet",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function SheetDemo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>Voir le devis</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Devis DV-2026-014</SheetTitle>
            <SheetDescription>Atelier Lumen · Refonte site · 3 200 €</SheetDescription>
          </SheetHeader>
          <div className="flex-1 px-4 text-sm">Détail des lignes du devis.</div>
          <SheetFooter>
            <Button onClick={() => setOpen(false)}>Fermer</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}

export const Default: Story = { render: () => <SheetDemo /> };
