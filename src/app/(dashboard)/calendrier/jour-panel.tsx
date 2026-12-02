"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/date-picker";
import { Segmented } from "@/components/segmented";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";
import {
  conflitCreneau,
  estEnConge,
  estWeekend,
  formatJours,
  planifierPlage,
  plageDates,
  premierDuMois,
  restesDuMois,
  type EngagementMois,
  type Conge,
  type Creneau,
  type JourCalendrier,
  type Lieu,
  type TypeConge,
} from "@/lib/calendrier";
import type { ProjetCalendrier } from "@/lib/calendrier-data";

/** Ordre des sections du sélecteur de projet. */
const GROUPES_PROJETS: { type: ProjetCalendrier["type"]; label: string }[] = [
  { type: "client", label: "Client" },
  { type: "interne", label: "Interne" },
  { type: "prospect", label: "Prospect" },
];

const DUREES: { value: Creneau; label: string }[] = [
  { value: "jour", label: "Journée" },
  { value: "matin", label: "Matin" },
  { value: "apres_midi", label: "Après-midi" },
];

const LIEUX: { value: Lieu; label: string }[] = [
  { value: "distance", label: "À distance" },
  { value: "presentiel", label: "Présentiel" },
];

const ONGLETS: { value: Mode; label: string }[] = [
  { value: "jour", label: "Jour" },
  { value: "conges", label: "Congés" },
];

const TYPES_CONGE: { value: TypeConge; label: string }[] = [
  { value: "conges", label: "Congés" },
  { value: "indisponible", label: "Indisponible" },
];

type Mode = "jour" | "conges";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projets: ProjetCalendrier[];
  /** Entrées de la période affichée, pour détecter les conflits. */
  entrees: JourCalendrier[];
  conges: Conge[];
  /** Entrée en cours de modification ; absent = création. */
  entree?: JourCalendrier | null;
  /** Date pré-remplie à la création. */
  dateDefaut?: string;
  creneauDefaut?: Creneau;
  /** Onglet à l'ouverture, en création. */
  modeDefaut?: Mode;
  /** Projet pré-sélectionné en création (depuis une pastille « À placer »). */
  projetDefaut?: string;
  /** Répartition des jours à placer, pour l'aide et le suffixe du toast. */
  lignes?: EngagementMois[];
  /** Google Agenda connecté : affiche l'interrupteur « Bloquer dans Google Agenda ». */
  googleConnecte?: boolean;
  onSaved: () => void;
}

function libelleMoisLong(iso: string) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" });
}

export function JourPanel({
  open,
  onOpenChange,
  projets,
  entrees,
  conges,
  entree,
  dateDefaut,
  creneauDefaut,
  modeDefaut,
  projetDefaut,
  lignes = [],
  googleConnecte,
  onSaved,
}: Props) {
  const modification = !!entree;
  // Le parent remonte ce composant à chaque ouverture (clé) : l'état initial se calcule ici, sans effet.
  const [mode, setMode] = useState<Mode>(modification ? "jour" : modeDefaut ?? "jour");
  // Projets proposés : en cours et prospection. Le projet de l'entrée modifiée reste visible même s'il est clôturé.
  const projetsPlanifiables = projets.filter(
    (p) => p.statut === "en_cours" || p.statut === "prospection" || p.id === entree?.projet_id
  );
  const [projetId, setProjetId] = useState(entree?.projet_id ?? projetDefaut ?? projetsPlanifiables[0]?.id ?? "");
  const [creneau, setCreneau] = useState<Creneau>(entree?.creneau ?? creneauDefaut ?? "jour");
  const [lieu, setLieu] = useState<Lieu>(entree?.lieu ?? "distance");
  // En mode congés, « date » est le « Du » et « jusqua » le « Au ».
  const [date, setDate] = useState(entree?.date ?? dateDefaut ?? new Date().toISOString().slice(0, 10));
  const [jusqua, setJusqua] = useState("");
  const [note, setNote] = useState(entree?.note ?? "");
  const [bloque, setBloque] = useState(entree?.bloque_agenda ?? false);
  const [typeConge, setTypeConge] = useState<TypeConge>("conges");
  const [saving, setSaving] = useState(false);

  const enConges = mode === "conges";
  // Jours à placer du projet pour le mois de la date (mois passés ignorés).
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const moisDeLaDate = premierDuMois(date || aujourdhui);
  const prevusMois = lignes
    .filter((l) => l.projet_id === projetId && l.mois === moisDeLaDate)
    .reduce((s, l) => s + l.jours, 0);
  const resteMois = restesDuMois(lignes, entrees, moisDeLaDate, aujourdhui, projetId).reduce((s, r) => s + r.reste, 0);
  const aideAPlacer =
    !enConges && !modification && prevusMois > 0
      ? resteMois > 0
        ? `Il reste ${formatJours(resteMois)} à placer pour ${projets.find((p) => p.id === projetId)?.nom ?? "ce projet"} en ${libelleMoisLong(moisDeLaDate)}.`
        : `Les ${formatJours(prevusMois)} de ${libelleMoisLong(moisDeLaDate)} sont déjà placés.`
      : null;

  /** Suffixe du toast après ajout : jours restant à placer dans le mois. */
  function suffixeAPlacer(ajoutes: string[]): string {
    if (prevusMois <= 0) return "";
    const valeur = creneau === "jour" ? 1 : 0.5;
    const ajoutesMois = ajoutes.filter((d) => premierDuMois(d) === moisDeLaDate).length * valeur;
    const restant = Math.max(0, resteMois - ajoutesMois);
    return restant > 0
      ? ` · reste ${formatJours(restant)} à placer en ${libelleMoisLong(moisDeLaDate)}`
      : ` · ${libelleMoisLong(moisDeLaDate)} complet`;
  }

  const dateValide = !!date;
  const plageValide = !jusqua || jusqua >= date;
  // §5 : le présentiel bloque toujours ; la distance seulement si l'interrupteur est activé.
  const bloqueAgenda = lieu === "presentiel" || bloque;

  async function enregistrerConge() {
    setSaving(true);
    const supabase = createClient();
    const fin = jusqua || date;
    // Relu en base : la période peut dépasser celle affichée.
    const { data, error: errLecture } = await supabase.from("calendrier_jours").select("date").gte("date", date).lte("date", fin);
    if (errLecture) {
      setSaving(false);
      return toast.error("Impossible de vérifier le calendrier.");
    }
    const planifies = new Set((data ?? []).map((d: { date: string }) => d.date)).size;
    if (planifies > 0) {
      setSaving(false);
      return toast.error(`${planifies} jour${planifies > 1 ? "s" : ""} déjà planifié${planifies > 1 ? "s" : ""} sur cette période. Déplace-les ou supprime-les d'abord.`);
    }
    const { error } = await supabase.from("calendrier_conges").insert({
      type: typeConge,
      date_debut: date,
      date_fin: fin,
      libelle: note.trim(),
    });
    setSaving(false);
    if (error) return toast.error("Impossible d'enregistrer ces congés.");
    const ouvres = plageDates(date, fin).filter((d) => !estWeekend(d)).length;
    toast.success(`${typeConge === "conges" ? "Congés ajoutés" : "Indisponibilité ajoutée"} · ${formatJours(ouvres)} ouvré${ouvres > 1 ? "s" : ""}`);
    onOpenChange(false);
    onSaved();
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!dateValide || !plageValide) return;
    if (enConges) return enregistrerConge();
    if (!projetId) return;
    setSaving(true);
    const supabase = createClient();

    if (modification && entree) {
      if (conflitCreneau(entrees, date, creneau, entree.id)) {
        setSaving(false);
        return toast.error("Ce créneau est déjà pris.");
      }
      if (estEnConge(conges, date)) {
        setSaving(false);
        return toast.error("Ce jour n'est pas disponible.");
      }
      const { error } = await supabase
        .from("calendrier_jours")
        .update({ projet_id: projetId, date, creneau, lieu, bloque_agenda: bloqueAgenda, note: note.trim(), updated_at: new Date().toISOString() })
        .eq("id", entree.id);
      setSaving(false);
      if (error) return toast.error("Impossible de modifier ce jour.");
      toast.success("Jour modifié");
      onOpenChange(false);
      return onSaved();
    }

    const fin = jusqua || date;
    const { ajoutees, ignorees } = planifierPlage(entrees, date, fin, creneau);
    const ajoutables = ajoutees.filter((d) => !estEnConge(conges, d));
    const bloqueConge = ajoutees.length - ajoutables.length;

    if (ajoutables.length === 0) {
      setSaving(false);
      if (estWeekend(date) && !jusqua) return toast.error("Ce jour est un week-end : rien à ajouter.");
      return toast.error(bloqueConge > 0 ? "Ce jour n'est pas disponible." : "Ce créneau est déjà pris.");
    }

    const lignes = ajoutables.map((d) => ({
      projet_id: projetId,
      date: d,
      creneau,
      lieu,
      bloque_agenda: bloqueAgenda,
      note: note.trim(),
    }));
    const { error } = await supabase.from("calendrier_jours").insert(lignes);
    setSaving(false);
    if (error) return toast.error("Impossible d'ajouter ces jours.");

    const nom = projets.find((p) => p.id === projetId)?.nom ?? "";
    const n = ajoutables.length;
    const details = [
      ignorees > 0 ? `${ignorees} ignoré${ignorees > 1 ? "s" : ""}, déjà pris` : "",
      bloqueConge > 0 ? `${bloqueConge} sur congé` : "",
    ].filter(Boolean);
    toast.success(`${n} ${n > 1 ? "jours ajoutés" : "jour ajouté"} · ${nom}${details.length ? ` (${details.join(", ")})` : ""}${suffixeAPlacer(ajoutables)}`);
    onOpenChange(false);
    onSaved();
  }

  async function supprimer() {
    if (!entree) return;
    const supabase = createClient();
    const { error } = await supabase.from("calendrier_jours").delete().eq("id", entree.id);
    if (error) return toast.error("Impossible de supprimer ce jour.");
    toast.success("Jour supprimé");
    onOpenChange(false);
    onSaved();
  }

  const titre = modification ? "Modifier le jour" : "Ajouter un évènement";

  return (
    <SidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={titre}
      footer={
        <>
          {modification && (
            <Button type="button" variant="destructive" onClick={supprimer} className="mr-auto">
              Supprimer
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button
            type="submit"
            form="form-jour"
            disabled={saving || !dateValide || !plageValide || (!enConges && !projetId)}
          >
            {saving ? "Enregistrement…" : modification ? "Enregistrer" : "Ajouter"}
          </Button>
        </>
      }
    >
      <form id="form-jour" onSubmit={enregistrer} className="flex flex-col gap-4">
        {!modification && (
          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <TabsList className="grid w-full grid-cols-2">
              {ONGLETS.map((o) => (
                <TabsTrigger key={o.value} value={o.value}>{o.label}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {enConges ? (
          <div className="flex flex-col gap-1.5">
            <Label>Type *</Label>
            <Segmented label="Type" value={typeConge} onChange={setTypeConge} options={TYPES_CONGE} fill />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jour-projet">Projet *</Label>
              <Select value={projetId} items={projetsPlanifiables.map((p) => ({ value: p.id, label: p.nom }))} onValueChange={(v) => setProjetId(v ?? "")}>
                <SelectTrigger id="jour-projet" className="w-full"><SelectValue placeholder="Choisir un projet" /></SelectTrigger>
                <SelectContent>
                  {GROUPES_PROJETS.map((groupe) => {
                    const membres = projetsPlanifiables.filter((p) => p.type === groupe.type);
                    if (membres.length === 0) return null;
                    return (
                      <SelectGroup key={groupe.type}>
                        <SelectLabel>{groupe.label}</SelectLabel>
                        {membres.map((p) => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
                      </SelectGroup>
                    );
                  })}
                </SelectContent>
              </Select>
              {aideAPlacer && <p className="text-xs text-muted-foreground">{aideAPlacer}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Durée *</Label>
              <Segmented label="Durée" value={creneau} onChange={setCreneau} options={DUREES} fill />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Lieu *</Label>
              <Segmented label="Lieu" value={lieu} onChange={setLieu} options={LIEUX} fill />
            </div>

            {googleConnecte && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Bloquer dans Google Agenda</span>
                  <span className="text-xs text-muted-foreground">
                    {lieu === "presentiel" ? "Présentiel : toujours bloqué dans Google Agenda." : "Crée un événement « Occupé » dans ton agenda principal."}
                  </span>
                </span>
                <Switch
                  checked={bloqueAgenda}
                  disabled={lieu === "presentiel"}
                  onCheckedChange={(v) => setBloque(Boolean(v))}
                  aria-label="Bloquer dans Google Agenda"
                />
              </div>
            )}
          </>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="jour-date">{enConges ? "Du *" : "Date *"}</Label>
            <DatePicker id="jour-date" value={date} onChange={setDate} />
          </div>
          {!modification && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jour-jusqua">{enConges ? "Au" : "Jusqu'au (optionnel)"}</Label>
              <DatePicker id="jour-jusqua" value={jusqua} onChange={setJusqua} min={date} placeholder="Choisir une date" invalid={!plageValide} />
            </div>
          )}
        </div>
        {!modification && !enConges && jusqua && plageValide && (
          <p className="text-xs text-muted-foreground">Les week-ends et les créneaux déjà pris sont ignorés.</p>
        )}
        {enConges && jusqua && plageValide && (
          <p className="text-xs text-muted-foreground">Les week-ends ne sont pas comptés. Une période ne peut pas contenir de jours déjà planifiés.</p>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="jour-note">{enConges ? "Libellé (privé)" : "Note (privée)"}</Label>
          <Input
            id="jour-note"
            placeholder={enConges ? "ex. vacances d'hiver" : "ex. atelier de cadrage"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </form>
    </SidePanel>
  );
}
