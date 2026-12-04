"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Amount } from "@/components/amount";
import { Segmented } from "@/components/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { TransactionCA, TransactionStatut } from "@/lib/types";
import { formatEuro } from "@/lib/format";
import { MOIS_LONGS, pad2 } from "./tresorerie-model";
import type { ProjetCouleur } from "./tresorerie-projection";
import { cn } from "@/lib/utils";

/** États dans l'ordre de la maquette : Prévisionnel → Signé → Facturé → Payé. */
export const ETAT_LABEL: Record<TransactionStatut, string> = {
  previsionnel: "Prévisionnel",
  signe: "Signé",
  en_attente: "Facturé",
  paye: "Payé",
};

export const ETAT_SUIVANT: Partial<Record<TransactionStatut, TransactionStatut>> = {
  previsionnel: "signe",
  signe: "en_attente",
  en_attente: "paye",
};

const ETAT_STYLE: Record<string, string> = {
  previsionnel: "bg-secondary text-secondary-foreground",
  signe: "bg-[var(--state-signed)]/20 text-foreground",
  en_attente: "bg-chart-2/20 text-foreground",
};

type Filtre = "tous" | "retard" | "en_attente" | "signe" | "previsionnel";

interface Props {
  transactions: TransactionCA[]; // non payées
  projets: ProjetCouleur[];
  devisNoms: Record<string, string>;
  aujourdhui: string; // yyyy-mm-dd
  onAvancer: (t: TransactionCA) => void;
}

const eurE = (n: number) => formatEuro(Math.round(n));
const dateCourte = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][d.getMonth()]} ${d.getFullYear()}`;
};

const estEnRetard = (t: TransactionCA, aujourdhui: string) => t.date < aujourdhui;
const nomDuProjet = (projets: ProjetCouleur[], id: string | null) => projets.find((p) => p.id === id)?.nom ?? "Projet";
const couleurDuProjet = (projets: ProjetCouleur[], id: string | null) => projets.find((p) => p.id === id)?.couleur ?? "var(--muted-foreground)";

/** Encaissements à venir : liste groupée par mois, « En retard » en tête, passage d'état au clic. */
export function TresorerieEncaissements({ transactions, projets, devisNoms, aujourdhui, onAvancer }: Props) {
  const [projet, setProjet] = useState("tous");
  const [filtre, setFiltre] = useState<Filtre>("tous");

  const couleurProjet = (id: string | null) => couleurDuProjet(projets, id);
  const nomProjet = (id: string | null) => nomDuProjet(projets, id);
  const enRetard = (t: TransactionCA) => estEnRetard(t, aujourdhui);

  const projetsDus = useMemo(() => {
    const ids = [...new Set(transactions.map((t) => t.projet_id ?? ""))];
    return ids.map((id) => ({ id, nom: nomDuProjet(projets, id || null) }));
  }, [transactions, projets]);

  const filtrees = useMemo(() => {
    return transactions.filter((t) => {
      if (projet !== "tous" && (t.projet_id ?? "") !== projet) return false;
      if (filtre === "retard") return estEnRetard(t, aujourdhui);
      if (filtre !== "tous" && t.statut !== filtre) return false;
      return true;
    });
  }, [transactions, projet, filtre, aujourdhui]);

  const total = filtrees.reduce((s, t) => s + t.montant, 0);
  const totalRetard = transactions.filter((t) => estEnRetard(t, aujourdhui)).reduce((s, t) => s + t.montant, 0);

  // Regroupement : « En retard » d'abord, puis par mois d'échéance
  const groupes = useMemo(() => {
    const tries = [...filtrees].sort((a, b) => a.date.localeCompare(b.date));
    const map = new Map<string, TransactionCA[]>();
    for (const t of tries) {
      const cle = estEnRetard(t, aujourdhui) ? "retard" : t.date.slice(0, 7);
      map.set(cle, [...(map.get(cle) ?? []), t]);
    }
    return [...map.entries()].sort(([a], [b]) => (a === "retard" ? -1 : b === "retard" ? 1 : a.localeCompare(b)));
  }, [filtrees, aujourdhui]);

  const titreGroupe = (cle: string) => {
    if (cle === "retard") return "En retard";
    const [y, m] = cle.split("-").map(Number);
    const nom = MOIS_LONGS[m - 1];
    return `${nom.charAt(0).toUpperCase()}${nom.slice(1)} ${y}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {transactions.length
            ? `${filtrees.length} paiement${filtrees.length > 1 ? "s" : ""} · ${eurE(total)}${totalRetard > 0 ? ` dont ${eurE(totalRetard)} en retard` : ""}`
            : "Rien à encaisser pour le moment"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={projet}
            items={[{ value: "tous", label: "Tous les projets" }, ...projetsDus.map((p) => ({ value: p.id, label: p.nom }))]}
            onValueChange={(v) => setProjet(v ?? "tous")}
          >
            <SelectTrigger aria-label="Projet" className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous les projets</SelectItem>
              {projetsDus.map((p) => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
            </SelectContent>
          </Select>
          <Segmented
            label="Statut"
            value={filtre}
            onChange={(v) => setFiltre(v as Filtre)}
            options={[
              { value: "tous", label: "Tous" },
              { value: "retard", label: "En retard" },
              { value: "en_attente", label: "Facturés" },
              { value: "signe", label: "Signés" },
              { value: "previsionnel", label: "Prévisionnels" },
            ]}
          />
        </div>
      </div>

      {transactions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Tous les paiements sont encaissés.</p>
      ) : filtrees.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun paiement ne correspond à ces filtres.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groupes.map(([cle, items]) => (
            <div key={cle} className="flex flex-col">
              <div className={cn("flex items-baseline justify-between border-b border-border py-2 text-sm", cle === "retard" && "text-warning")}>
                <span className="font-medium">{titreGroupe(cle)}</span>
                <span className="tabular-nums">{eurE(items.reduce((s, t) => s + t.montant, 0))}</span>
              </div>
              <ul className="flex flex-col divide-y divide-border">
                {items.map((t) => {
                  const suivant = ETAT_SUIVANT[t.statut];
                  const retard = enRetard(t);
                  return (
                    <li key={t.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 py-2.5 text-sm md:grid-cols-[auto_12rem_1fr_9rem_7rem]">
                      {suivant ? (
                        <button
                          type="button"
                          onClick={() => onAvancer(t)}
                          title={`Passer à « ${ETAT_LABEL[suivant]} »`}
                          aria-label={`${ETAT_LABEL[t.statut]}, passer à ${ETAT_LABEL[suivant]}`}
                          className={cn("inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors hover:brightness-110 outline-none focus-visible:ring-3 focus-visible:ring-ring/50", ETAT_STYLE[t.statut])}
                        >
                          {ETAT_LABEL[t.statut]}
                          <ChevronRight className="size-3.5" aria-hidden />
                        </button>
                      ) : (
                        <span className="inline-flex h-8 items-center rounded-full bg-primary/20 px-3 text-xs font-medium">{ETAT_LABEL[t.statut]}</span>
                      )}
                      <span className="col-span-1 flex min-w-0 items-center gap-2 md:col-span-1">
                        <i className="size-2 shrink-0 rounded-full" style={{ background: couleurProjet(t.projet_id) }} aria-hidden />
                        <span className="truncate">{nomProjet(t.projet_id)}</span>
                      </span>
                      <span className="col-span-2 flex min-w-0 flex-col md:col-span-1">
                        <span className="truncate">{t.libelle || "Paiement"}</span>
                        <small className="text-xs text-muted-foreground">{t.devis_id ? devisNoms[t.devis_id] ?? "Devis" : "Hors devis"}</small>
                      </span>
                      <span className="flex items-center gap-2 text-xs tabular-nums text-muted-foreground md:justify-start">
                        {retard && <span className="rounded-full bg-warning/20 px-2 py-0.5 font-medium text-warning">En retard</span>}
                        {dateCourte(t.date)}
                      </span>
                      <span className="text-right font-medium tabular-nums"><Amount value={t.montant} /></span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function echeanceAujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
