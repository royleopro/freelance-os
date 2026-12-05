"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Devis, TransactionCA, TransactionStatut } from "@/lib/types";
import { formatEuro, formatHeures } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { DetailDialog } from "@/components/detail-dialog";
import { cn } from "@/lib/utils";

/** Les quatre états de paiement, dans l'ordre de la maquette (prévisionnel → signé → facturé → payé). */
export const ETATS: { value: TransactionStatut; label: string; couleur: string }[] = [
  { value: "previsionnel", label: "Prévisionnel", couleur: "color-mix(in oklab, var(--chart-3) 45%, var(--card))" },
  { value: "signe", label: "Signé", couleur: "var(--state-signed)" },
  { value: "en_attente", label: "Facturé", couleur: "var(--chart-2)" },
  { value: "paye", label: "Payé", couleur: "var(--chart-1)" },
];

const SUIVANT: Partial<Record<TransactionStatut, TransactionStatut>> = {
  previsionnel: "signe",
  signe: "en_attente",
  en_attente: "paye",
};

const libelleEtat = (s: TransactionStatut) => ETATS.find((e) => e.value === s)?.label ?? s;

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateCourte(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

interface Props {
  devisList: Devis[];
  transactions: TransactionCA[];
  heuresParDevis: Record<string, number>;
  capacite: (d: Devis) => number;
  onChanged: () => void;
  onAddPayment: (devisId: string | null) => void;
  /** Ouvre le panneau de modification ; `serieIds` = toutes les échéances de la série (ou [id]). */
  onEdit: (t: TransactionCA, serieIds: string[]) => void;
}

export function PaiementsDevis({ devisList, transactions, heuresParDevis, capacite, onChanged, onAddPayment, onEdit }: Props) {
  const [filtre, setFiltre] = useState<"tous" | "a_encaisser" | "payes">("tous");
  const [ouverts, setOuverts] = useState<Set<string>>(new Set());
  const [series, setSeries] = useState<Set<string>>(new Set());
  const [aSupprimer, setASupprimer] = useState<TransactionCA | null>(null);
  const [porteeSuppr, setPorteeSuppr] = useState<"cette" | "serie">("cette");
  const aujourdhui = todayIso();

  const toggle = (set: Set<string>, id: string, setter: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  };

  const filtrer = (l: TransactionCA[]) =>
    filtre === "tous" ? l : filtre === "payes" ? l.filter((t) => t.statut === "paye") : l.filter((t) => t.statut !== "paye");

  const totalPaye = transactions.filter((t) => t.statut === "paye").reduce((s, t) => s + t.montant, 0);
  const totalRestant = transactions.filter((t) => t.statut !== "paye").reduce((s, t) => s + t.montant, 0);

  async function avancer(t: TransactionCA) {
    const suivant = SUIVANT[t.statut];
    if (!suivant) return;
    const miseAJour: { statut: TransactionStatut; date_paiement?: string } = { statut: suivant };
    if (suivant === "paye") miseAJour.date_paiement = aujourdhui;
    const { error } = await createClient().from("transactions_ca").update(miseAJour).eq("id", t.id);
    if (error) toast.error("Erreur", { description: "Impossible de changer le statut." });
    else {
      toast.success(`Passé à « ${libelleEtat(suivant)} »`);
      onChanged();
    }
  }

  function serieDe(t: TransactionCA): string[] {
    return transactions
      .filter((x) => x.projet_id === t.projet_id && x.libelle === t.libelle && x.montant === t.montant && (x.devis_id ?? null) === (t.devis_id ?? null))
      .map((x) => x.id);
  }

  async function supprimer() {
    if (!aSupprimer) return;
    const ids = porteeSuppr === "serie" ? serieDe(aSupprimer) : [aSupprimer.id];
    const { error } = await createClient().from("transactions_ca").delete().in("id", ids);
    if (error) toast.error("Erreur", { description: "Impossible de supprimer le paiement." });
    else {
      toast.success(ids.length > 1 ? `${ids.length} paiements supprimés` : "Paiement supprimé");
      onChanged();
    }
    setASupprimer(null);
    setPorteeSuppr("cette");
  }

  /** Regroupe les lignes d'une même série (même libellé, montant et devis) en une ligne repliable. */
  function regrouper(l: TransactionCA[]) {
    const cles = new Map<string, TransactionCA[]>();
    for (const t of l) {
      const cle = `${t.libelle}|${t.montant}|${t.devis_id ?? ""}`;
      cles.set(cle, [...(cles.get(cle) ?? []), t]);
    }
    const lignes: { cle: string; serie: boolean; items: TransactionCA[] }[] = [];
    for (const [cle, items] of cles) {
      const tries = [...items].sort((a, b) => a.date.localeCompare(b.date));
      if (tries.length > 1) lignes.push({ cle, serie: true, items: tries });
      else lignes.push({ cle, serie: false, items: tries });
    }
    return lignes.sort((a, b) => a.items[0].date.localeCompare(b.items[0].date));
  }

  function renderLigne(t: TransactionCA, indent?: boolean) {
    const enRetard = t.statut !== "paye" && t.date < aujourdhui;
    const suivant = SUIVANT[t.statut];
    return (
      <li key={t.id} className={cn("flex flex-wrap items-center gap-3 py-2 text-sm", indent && "pl-8")}>
        {suivant ? (
          <button type="button" onClick={() => avancer(t)} title={`Passer à « ${libelleEtat(suivant)} »`} className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium hover:bg-secondary">
            {libelleEtat(t.statut)} <ChevronRight className="size-3.5" aria-hidden />
          </button>
        ) : (
          <span className="inline-flex h-8 items-center rounded-full bg-chart-1/20 px-3 text-xs font-medium">{libelleEtat(t.statut)}</span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{t.libelle || "Paiement"}{t.note ? <span className="text-muted-foreground"> · {t.note}</span> : null}</span>
        </span>
        {enRetard && <Badge variant="destructive">En retard</Badge>}
        <span className="text-xs tabular-nums text-muted-foreground">{dateCourte(t.date)}</span>
        <span className="w-24 text-right tabular-nums font-medium"><Amount value={t.montant} /></span>
        <Button variant="ghost" size="icon-sm" aria-label="Modifier le paiement" onClick={() => onEdit(t, serieDe(t))}><Pencil /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Supprimer le paiement" onClick={() => { setPorteeSuppr("cette"); setASupprimer(t); }}><Trash2 /></Button>
      </li>
    );
  }

  function renderBarre(l: TransactionCA[], total: number) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex h-2 overflow-hidden rounded-full bg-secondary">
          {ETATS.map((e) => {
            const v = l.filter((t) => t.statut === e.value).reduce((s, t) => s + t.montant, 0);
            return v > 0 ? <div key={e.value} className="h-full" style={{ width: `${total > 0 ? (v / total) * 100 : 0}%`, background: e.couleur }} /> : null;
          })}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {ETATS.map((e) => {
            const v = l.filter((t) => t.statut === e.value).reduce((s, t) => s + t.montant, 0);
            return v > 0 ? (
              <li key={e.value} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: e.couleur }} aria-hidden />{e.label} <span className="tabular-nums text-foreground">{formatEuro(v)}</span></li>
            ) : null;
          })}
        </ul>
      </div>
    );
  }

  function renderGroupe({ id, titre, meta, total, chip, enTete, children, actionAjout }: {
    id: string; titre: string; meta: string; total: number; chip?: React.ReactNode; enTete?: React.ReactNode; children?: React.ReactNode; actionAjout: React.ReactNode;
  }) {
    const ouvert = ouverts.has(id);
    return (
      <div key={id} className="rounded-xl border border-border">
        <button type="button" aria-expanded={ouvert} onClick={() => toggle(ouverts, id, setOuverts)} className="flex w-full items-center justify-between gap-3 rounded-xl p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium">{titre}</span>
              {chip}
            </span>
            <span className="text-xs text-muted-foreground">{meta}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <span className="font-mono tabular-nums"><Amount value={total} /></span>
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", ouvert && "rotate-180")} aria-hidden />
          </span>
        </button>
        {ouvert && (
          <div className="flex flex-col gap-4 border-t border-border p-4">
            {enTete}
            {children}
            {actionAjout}
          </div>
        )}
      </div>
    );
  }

  const groupes = devisList.map((d) => {
    const l = transactions.filter((t) => t.devis_id === d.id);
    const lFiltres = filtrer(l);
    const cap = capacite(d);
    const attr = heuresParDevis[d.id] ?? 0;
    const pct = cap > 0 ? Math.round((attr / cap) * 100) : 0;
    const signe = d.statut === "signe";
    const enTete = (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-sm"><span>Heures réalisées</span><span className="tabular-nums">{formatHeures(attr)} / {formatHeures(cap)} · {pct} %</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-chart-2" style={{ width: `${Math.min(100, pct)}%` }} /></div>
        </div>
        {l.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Paiements</span>
            {renderBarre(l, d.montant_total)}
          </div>
        )}
        {!signe && (
          <p className="text-sm text-muted-foreground">Devis non signé : seuls des paiements prévisionnels peuvent être ajoutés.</p>
        )}
      </div>
    );
    const corps = (
      <div className="flex flex-col gap-1">
        {lFiltres.length === 0 ? (
          <p className="text-sm text-muted-foreground">{l.length ? "Aucun paiement dans ce filtre." : "Aucun paiement planifié."}</p>
        ) : (
          regrouper(lFiltres).map((ligne) =>
            ligne.serie ? (
              <div key={ligne.cle} className="flex flex-col">
                <button type="button" aria-expanded={series.has(ligne.cle)} onClick={() => toggle(series, ligne.cle, setSeries)} className="flex items-center gap-3 py-2 text-left text-sm">
                  <ChevronRight className={cn("size-4 transition-transform", series.has(ligne.cle) && "rotate-90")} aria-hidden />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">↻ {ligne.items[0].libelle || "Paiement récurrent"}</span>
                    <span className="text-xs text-muted-foreground">{formatEuro(ligne.items[0].montant)} par mois · {ligne.items.length} échéances · {ligne.items.filter((t) => t.statut === "paye").length} payée(s)</span>
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">{dateCourte(ligne.items[0].date)} → {dateCourte(ligne.items[ligne.items.length - 1].date)}</span>
                  <span className="w-24 text-right tabular-nums font-medium"><Amount value={ligne.items.reduce((s, t) => s + t.montant, 0)} /></span>
                </button>
                {series.has(ligne.cle) && <ul className="flex flex-col divide-y divide-border">{ligne.items.map((t) => renderLigne(t, true))}</ul>}
              </div>
            ) : (
              <ul key={ligne.cle} className="flex flex-col divide-y divide-border">{renderLigne(ligne.items[0])}</ul>
            )
          )
        )}
      </div>
    );
    return renderGroupe({
      id: d.id,
      titre: d.libelle,
      meta: `${d.jours_signes ?? 0} j × ${formatEuro(d.jours_signes ? d.montant_total / d.jours_signes : 0)}`,
      total: d.montant_total,
      chip: <Badge variant={signe ? "default" : "outline"}>{signe ? "Signé" : "Envoyé"}</Badge>,
      enTete,
      children: corps,
      actionAjout: <Button variant="ghost" size="sm" className="self-start" onClick={() => onAddPayment(d.id)}><Plus /> Ajouter un paiement</Button>,
    });
  });

  const horsDevis = transactions.filter((t) => !t.devis_id);
  const horsDevisFiltres = filtrer(horsDevis);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground"><Amount value={totalPaye} /></span> payés · <span className="font-medium text-foreground"><Amount value={totalRestant} /></span> restent à encaisser
        </p>
        <div className="inline-flex rounded-lg bg-secondary p-1 text-sm" role="group" aria-label="Filtrer les paiements">
          {([["tous", "Tous"], ["a_encaisser", "À encaisser"], ["payes", "Payés"]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={filtre === v} onClick={() => setFiltre(v)} className={cn("h-8 rounded-md px-3 transition-colors", filtre === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
      </div>

      {devisList.length === 0 && horsDevis.length === 0 && (
        <p className="text-sm text-muted-foreground">Aucun devis ni paiement pour ce projet.</p>
      )}

      {groupes}

      {renderGroupe({
        id: "hors-devis",
        titre: "Hors devis",
        meta: horsDevis.length > 0
          ? `${horsDevis.length} paiement${horsDevis.length > 1 ? "s" : ""} non rattaché${horsDevis.length > 1 ? "s" : ""} à un devis`
          : "Aucun paiement hors devis",
        total: horsDevis.reduce((s, t) => s + t.montant, 0),
        enTete: horsDevis.length > 0 ? renderBarre(horsDevis, horsDevis.reduce((s, t) => s + t.montant, 0)) : undefined,
        actionAjout: <Button variant="ghost" size="sm" className="self-start" onClick={() => onAddPayment(null)}><Plus /> Ajouter un paiement</Button>,
        children: horsDevis.length === 0 ? (
          <p className="text-sm text-muted-foreground">Seuls des paiements prévisionnels peuvent être ajoutés hors devis.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {horsDevisFiltres.map((t) => renderLigne(t))}
          </ul>
        ),
      })}

      {devisList.length === 0 && horsDevis.length === 0 && (
        <Button variant="secondary" className="self-start" onClick={() => onAddPayment(null)}><Plus /> Ajouter un paiement</Button>
      )}

      <DetailDialog
        open={aSupprimer !== null}
        onOpenChange={(o) => { if (!o) { setASupprimer(null); setPorteeSuppr("cette"); } }}
        title="Supprimer ce paiement ?"
        description={aSupprimer ? `« ${aSupprimer.libelle || "Paiement"} » · ${formatEuro(aSupprimer.montant)} · ${dateCourte(aSupprimer.date)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setASupprimer(null)}>Annuler</Button>
            <Button variant="destructive" onClick={supprimer}>Supprimer</Button>
          </>
        }
      >
        {aSupprimer && serieDe(aSupprimer).length > 1 && (
          <fieldset className="flex flex-col gap-2 rounded-xl border border-border p-4 text-sm">
            <legend className="px-1 text-muted-foreground">Cette suppression s&apos;applique à</legend>
            <label className="flex items-start gap-2">
              <input type="radio" name="suppr" checked={porteeSuppr === "cette"} onChange={() => setPorteeSuppr("cette")} className="mt-1 accent-primary" />
              <span>Cette échéance seulement</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="suppr" checked={porteeSuppr === "serie"} onChange={() => setPorteeSuppr("serie")} className="mt-1 accent-primary" />
              <span>Toute la série ({serieDe(aSupprimer).length} paiements)</span>
            </label>
          </fieldset>
        )}
      </DetailDialog>
    </div>
  );
}
