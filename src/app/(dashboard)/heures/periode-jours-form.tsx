"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/date-picker";
import type { PeriodeHeures } from "./periodes-heures";

interface Props {
  periode: PeriodeHeures;
  onApply: (periode: PeriodeHeures) => void;
}

/** Plage personnalisée en dates (Du / Au), avec le même message d'erreur que Statistiques. */
export function PeriodeJoursForm({ periode, onApply }: Props) {
  const [du, setDu] = useState(periode.s);
  const [au, setAu] = useState(periode.e);
  const [erreur, setErreur] = useState(false);

  function appliquer() {
    if (!du || !au || au < du) {
      setErreur(true);
      return;
    }
    onApply({ key: "perso", s: du, e: au });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Du</span>
          <DatePicker value={du} onChange={(v) => { setDu(v); setErreur(false); }} max={au || undefined} />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Au</span>
          <DatePicker value={au} onChange={(v) => { setAu(v); setErreur(false); }} min={du || undefined} />
        </div>
      </div>
      {erreur && <p className="text-sm text-destructive">La fin doit suivre le début.</p>}
      <Button type="button" variant="secondary" onClick={appliquer} className="h-10">Appliquer</Button>
    </div>
  );
}
