"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import type { DevisStatut, TransactionStatut } from "@/lib/types";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/segmented";
import { DatePicker } from "@/components/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatEuro } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface DevisOption {
  id: string;
  libelle: string;
  montant: number;
  reste: number;
  statut: DevisStatut;
}

/** Les quatre états de paiement de la maquette. */
const STATUTS: { value: TransactionStatut; label: string }[] = [
  { value: "previsionnel", label: "Prévisionnel" },
  { value: "signe", label: "Signé" },
  { value: "en_attente", label: "Facturé" },
  { value: "paye", label: "Payé" },
];

const SERIE_MAX = 36;

export interface TransactionEdition {
  id: string;
  montant: number;
  date: string;
  statut: TransactionStatut;
  devis_id: string | null;
  libelle: string;
  note: string;
  /** Identifiants de toutes les échéances de la série (y compris celle-ci), si c'est une série. */
  serieIds: string[];
}

interface Props {
  projetId: string;
  devisOptions: DevisOption[];
  /** Devis présélectionné à la création (depuis un groupe de devis). */
  devisId?: string | null;
  /** Renseigné = mode modification. */
  edition?: TransactionEdition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function ajouterMois(iso: string, mois: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const cible = new Date(y, m - 1 + mois, 1);
  const dernier = new Date(cible.getFullYear(), cible.getMonth() + 1, 0).getDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${cible.getFullYear()}-${pad(cible.getMonth() + 1)}-${pad(Math.min(d, dernier))}`;
}

function moisEntre(a: string, b: string) {
  const A = new Date(a + "T00:00:00");
  const B = new Date(b + "T00:00:00");
  return (B.getFullYear() - A.getFullYear()) * 12 + B.getMonth() - A.getMonth();
}

function dateLongue(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function PaiementPanel({ projetId, devisOptions, devisId, edition, open, onOpenChange, onSaved }: Props) {
  const modification = !!edition;
  const [montant, setMontant] = useState(edition ? String(edition.montant) : "");
  const [echeance, setEcheance] = useState(edition?.date ?? todayIso());
  const [statut, setStatut] = useState<TransactionStatut>(edition?.statut ?? "signe");
  const [devis, setDevis] = useState<string>(edition?.devis_id ?? devisId ?? "");
  const [libelle, setLibelle] = useState(edition?.libelle ?? "");
  const [note, setNote] = useState(edition?.note ?? "");
  const [recurrent, setRecurrent] = useState(false);
  const [fin, setFin] = useState("");
  const [portee, setPortee] = useState<"cette" | "serie">("cette");
  const [saving, setSaving] = useState(false);

  const serieTaille = edition?.serieIds.length ?? 0;
  const estSerie = serieTaille > 1;

  // Aperçu de la récurrence (création)
  let apercu = "";
  let erreurFin = "";
  const nRecurrence = recurrent && fin ? moisEntre(echeance, fin) + 1 : 0;
  if (recurrent) {
    if (!fin) erreurFin = "Choisis la date de fin de la série.";
    else if (nRecurrence < 2) erreurFin = "La fin doit être au moins un mois après la première échéance.";
    else if (nRecurrence > SERIE_MAX) erreurFin = `Une série est limitée à ${SERIE_MAX} échéances.`;
    else {
      const m = parseFloat(montant) || 0;
      apercu = `${nRecurrence} paiements${m > 0 ? ` de ${formatEuro(m)} · ${formatEuro(m * nRecurrence)} au total` : ""} — du ${dateLongue(echeance)} au ${dateLongue(ajouterMois(echeance, nRecurrence - 1))}, un par mois`;
    }
  }

  const devisChoisi = devisOptions.find((d) => d.id === devis);
  // Hors devis, ou devis pas encore signé : seul le prévisionnel est possible (création uniquement).
  const previsionnelSeul = !modification && (!devis || devisChoisi?.statut !== "signe");
  const statutSaisi: TransactionStatut = previsionnelSeul ? "previsionnel" : statut;
  const suggestions = !modification && devisChoisi
    ? [
        { label: "Acompte 30 %", valeur: Math.round(devisChoisi.montant * 0.3) },
        { label: "50 %", valeur: Math.round(devisChoisi.montant * 0.5) },
        { label: "Solde", valeur: Math.round(devisChoisi.reste) },
      ].filter((s) => s.valeur > 0)
    : [];

  const montantValide = parseFloat(montant) > 0;
  const canSubmit = montantValide && echeance !== "" && (!recurrent || (!erreurFin && !modification)) && !saving;

  function reset() {
    setMontant("");
    setEcheance(todayIso());
    setStatut("signe");
    setDevis(devisId ?? "");
    setLibelle("");
    setNote("");
    setRecurrent(false);
    setFin("");
    setPortee("cette");
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    const supabase = createClient();
    const m = parseFloat(montant);
    const payload = {
      montant: m,
      devis_id: devis || null,
      libelle: libelle.trim(),
      note: note.trim(),
    };
    let erreur: { message: string } | null = null;

    if (modification && edition) {
      const toutes = portee === "serie" && estSerie;
      if (toutes) {
        const { error } = await supabase.from("transactions_ca").update(payload).in("id", edition.serieIds);
        erreur = error;
      }
      if (!erreur) {
        const { error } = await supabase
          .from("transactions_ca")
          .update({ ...(toutes ? {} : payload), statut, date: echeance, date_paiement: statut === "paye" ? echeance : null })
          .eq("id", edition.id);
        erreur = error;
      }
    } else {
      const dates: string[] = recurrent ? Array.from({ length: nRecurrence }, (_, i) => ajouterMois(echeance, i)) : [echeance];
      const lignes = dates.map((date, i) => ({
        projet_id: projetId,
        ...payload,
        date,
        // Les échéances suivantes ne sont pas encore payées : « payé » devient « prévisionnel ».
        statut: i === 0 ? statutSaisi : statutSaisi === "paye" ? "previsionnel" : statutSaisi,
        date_paiement: i === 0 && statutSaisi === "paye" ? date : null,
      }));
      const { error } = await supabase.from("transactions_ca").insert(lignes);
      erreur = error;
    }

    setSaving(false);
    if (erreur) {
      toast.error("Erreur", { description: modification ? "Impossible de modifier le paiement." : "Impossible d'ajouter le paiement." });
      return;
    }
    toast.success(modification ? (portee === "serie" && estSerie ? "Série modifiée" : "Paiement modifié") : recurrent ? `Série créée : ${nRecurrence} paiements` : "Paiement ajouté");
    reset();
    onOpenChange(false);
    onSaved();
  }

  return (
    <SidePanel
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
      title={modification ? "Modifier le paiement" : "Ajouter un paiement"}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => { reset(); onOpenChange(false); }}>Annuler</Button>
          <Button type="submit" form="form-paiement" disabled={!canSubmit}>{saving ? "Enregistrement…" : modification ? "Enregistrer" : "Ajouter"}</Button>
        </>
      }
    >
      <form id="form-paiement" onSubmit={enregistrer} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="paiement-montant">Montant (€) *</Label>
            <Input id="paiement-montant" type="number" inputMode="decimal" min={0} step="0.01" placeholder="ex. 1 500" value={montant} onChange={(e) => setMontant(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="paiement-echeance">{statut === "paye" ? "Date de paiement" : "Échéance"}</Label>
            <DatePicker id="paiement-echeance" value={echeance} onChange={setEcheance} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Statut</Label>
          {previsionnelSeul ? (
            <p className="flex h-10 items-center rounded-md border border-input px-3 text-sm text-muted-foreground">
              Prévisionnel{devis ? " — le devis n'est pas encore signé" : " — paiement hors devis"}
            </p>
          ) : (
            <Segmented label="Statut du paiement" value={statut} onChange={setStatut} options={STATUTS} className="w-full justify-between" />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="paiement-devis">Devis</Label>
          <Select value={devis} items={[{ value: "", label: "Hors devis" }, ...devisOptions.map((d) => ({ value: d.id, label: d.libelle }))]} onValueChange={(v) => setDevis(v ?? "")}>
            <SelectTrigger id="paiement-devis" className="w-full"><SelectValue placeholder="Hors devis" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">Hors devis</SelectItem>
              {devisOptions.map((d) => <SelectItem key={d.id} value={d.id}>{d.libelle}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">« Hors devis » pour un paiement prévisionnel ou récurrent non rattaché.</p>
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {suggestions.map((s) => (
                <button key={s.label} type="button" onClick={() => { setMontant(String(s.valeur)); if (!libelle && s.label !== "50 %") setLibelle(s.label); }} className="rounded-full border border-border px-3 py-1 text-xs hover:bg-secondary">
                  {s.label} · {formatEuro(s.valeur)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="paiement-libelle">Libellé</Label>
          <Input id="paiement-libelle" placeholder="ex. Acompte 30 %, Solde, Maintenance" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="paiement-note">Note</Label>
          <Input id="paiement-note" placeholder="facultatif" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>

        {!modification && (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <label className="flex items-start justify-between gap-3">
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">Paiement récurrent</span>
                <span className="text-xs text-muted-foreground">Répéter chaque mois jusqu&apos;à une date de fin.</span>
              </span>
              <Switch
                checked={recurrent}
                onCheckedChange={(v) => {
                  const on = Boolean(v);
                  setRecurrent(on);
                  if (on && !fin) setFin(ajouterMois(echeance, 5));
                }}
                aria-label="Paiement récurrent"
              />
            </label>
            {recurrent && (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="paiement-fin">Date de fin</Label>
                  <DatePicker id="paiement-fin" value={fin} onChange={setFin} min={echeance} placeholder="Choisir une date" />
                </div>
                <p className={cn("text-sm", erreurFin ? "text-destructive" : "text-muted-foreground")}>{erreurFin || apercu}</p>
              </>
            )}
          </div>
        )}

        {modification && estSerie && (
          <fieldset className="flex flex-col gap-2 rounded-xl border border-border p-4 text-sm">
            <legend className="px-1 text-muted-foreground">Cette modification s&apos;applique à</legend>
            <label className="flex items-start gap-2">
              <input type="radio" name="portee" value="cette" checked={portee === "cette"} onChange={() => setPortee("cette")} className="mt-1 accent-primary" />
              <span>Cette échéance seulement</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="portee" value="serie" checked={portee === "serie"} onChange={() => setPortee("serie")} className="mt-1 accent-primary" />
              <span>
                Toute la série ({serieTaille} paiements)
                <span className="block text-xs text-muted-foreground">Montant, libellé, note et devis. Les dates et statuts restent propres à chaque échéance.</span>
              </span>
            </label>
          </fieldset>
        )}
      </form>
    </SidePanel>
  );
}
