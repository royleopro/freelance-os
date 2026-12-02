"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MOIS_LABELS, anneeDe, indexMois, moisDe, type Plage } from "./periodes";

interface Props {
  plage: Plage;
  minAnnee: number;
  maxAnnee: number;
  onApply: (plage: Plage) => void;
}

/** Plage personnalisée par mois (Du / Au), comme la maquette Statistiques. */
export function PeriodeMoisForm({ plage, minAnnee, maxAnnee, onApply }: Props) {
  const [du, setDu] = useState({ mois: moisDe(plage.s), annee: anneeDe(plage.s) });
  const [au, setAu] = useState({ mois: moisDe(plage.e), annee: anneeDe(plage.e) });
  const [erreur, setErreur] = useState(false);

  const annees = Array.from({ length: maxAnnee - minAnnee + 1 }, (_, k) => minAnnee + k);
  const moisItems = MOIS_LABELS.map((m, i) => ({ value: String(i), label: m }));
  const anneeItems = annees.map((a) => ({ value: String(a), label: String(a) }));

  function appliquer() {
    const s = indexMois(du.annee, du.mois);
    const e = indexMois(au.annee, au.mois);
    if (e < s) {
      setErreur(true);
      return;
    }
    onApply({ s, e });
  }

  const champ = (
    titre: string,
    valeur: { mois: number; annee: number },
    set: (v: { mois: number; annee: number }) => void
  ) => (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm text-muted-foreground">{titre}</span>
      <div className="flex gap-2">
        <Select value={String(valeur.mois)} items={moisItems} onValueChange={(v) => v && set({ ...valeur, mois: Number(v) })}>
          <SelectTrigger aria-label={`Mois ${titre.toLowerCase()}`} className="min-w-0 flex-1"><SelectValue /></SelectTrigger>
          <SelectContent>{moisItems.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={String(valeur.annee)} items={anneeItems} onValueChange={(v) => v && set({ ...valeur, annee: Number(v) })}>
          <SelectTrigger aria-label={`Année ${titre.toLowerCase()}`} className="w-24"><SelectValue /></SelectTrigger>
          <SelectContent>{anneeItems.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        {champ("Du", du, (v) => { setDu(v); setErreur(false); })}
        {champ("Au", au, (v) => { setAu(v); setErreur(false); })}
      </div>
      {erreur && <p className="text-sm text-destructive">La fin doit suivre le début.</p>}
      <Button type="button" variant="secondary" onClick={appliquer} className="h-10">Appliquer</Button>
    </div>
  );
}
