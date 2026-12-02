"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { SidePanel } from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/date-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import {
  plageDates,
  posesProjetMois,
  premierDuMois,
  repartitionEquitable,
  repartitionValide,
  type EngagementMois,
  type JourCalendrier,
} from "@/lib/calendrier";
import { projetPlacable, sauverEngagement, supprimerEngagement, type Engagement, type ProjetCalendrier } from "@/lib/calendrier-data";

interface DevisOption {
  id: string;
  libelle: string;
  jours_signes: number;
  date_debut: string | null;
  date_fin: string | null;
}

const SAISIE_MANUELLE = "__manuel__";

/** Mois compris entre deux dates de mois (premier jour), inclus. */
function moisEntre(debut: string, fin: string): string[] {
  const mois: string[] = [];
  for (const d of plageDates(debut, fin)) {
    if (d.slice(8, 10) !== "01") continue;
    mois.push(d);
  }
  return mois;
}

function libelleMois(iso: string) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projets: ProjetCalendrier[];
  engagements: Engagement[];
  /** Entrées chargées, pour afficher les jours déjà posés par mois (quand ils sont connus). */
  entrees: JourCalendrier[];
  /** Répartition de tous les engagements, pour charger celle de l'engagement modifié. */
  lignes: EngagementMois[];
  /** Engagement en modification ; absent = création. */
  engagement?: Engagement | null;
  /** Projet pré-sélectionné en création. */
  projetDefaut?: string;
  onSaved: () => void;
}

export function EngagementPanel({ open, onOpenChange, projets, engagements, entrees, lignes, engagement, projetDefaut, onSaved }: Props) {
  const modification = !!engagement;
  const [projetId, setProjetId] = useState(engagement?.projet_id ?? projetDefaut ?? projets[0]?.id ?? "");
  const [devisOptions, setDevisOptions] = useState<DevisOption[]>([]);
  const [source, setSource] = useState<string>(engagement?.devis_id ?? SAISIE_MANUELLE);
  const [debut, setDebut] = useState(engagement?.mois_debut ?? "");
  const [fin, setFin] = useState(engagement?.mois_fin ?? "");
  const [total, setTotal] = useState(engagement ? String(engagement.total_jours) : "");
  const [repartition, setRepartition] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      lignes.filter((l) => engagement && l.engagement_id === engagement.id).map((l) => [l.mois, String(l.jours)])
    )
  );
  const [saving, setSaving] = useState(false);
  const [moisUnique, setMoisUnique] = useState<string>("");
  const [confirmerSuppression, setConfirmerSuppression] = useState(false);

  // Charge les devis du projet choisi.
  useEffect(() => {
    if (!open || !projetId) return;
    let annule = false;
    createClient()
      .from("devis")
      .select("id, libelle, jours_signes, date_debut, date_fin")
      .eq("projet_id", projetId)
      .then(({ data }) => {
        if (!annule) setDevisOptions((data as DevisOption[]) ?? []);
      });
    return () => { annule = true; };
  }, [open, projetId]);

  const mois = useMemo(() => (debut && fin && fin >= debut ? moisEntre(debut, fin) : []), [debut, fin]);
  const totalNum = parseFloat(total) || 0;
  const repartitionNum = mois.map((m) => parseFloat(repartition[m] ?? "0") || 0);
  const sommeRepartie = repartitionNum.reduce((s, v) => s + v, 0);
  const erreurValeurs = mois.length > 0 ? repartitionValide(repartitionNum) : null;
  const equilibre = Math.abs(sommeRepartie - totalNum) < 0.001;

  /** Répartit le total équitablement sur les mois de la plage. */
  function repartir(t: number, liste: string[]) {
    const valeurs = repartitionEquitable(t, liste.length);
    setRepartition(Object.fromEntries(liste.map((m, i) => [m, String(valeurs[i])])));
  }

  /** Met tout le total sur un seul mois, les autres mois de la plage à 0. */
  function toutSurUnMois(t: number, liste: string[], moisChoisi: string) {
    setRepartition(Object.fromEntries(liste.map((m) => [m, m === moisChoisi ? String(t) : "0"])));
  }

  function choisirDevis(valeur: string) {
    setSource(valeur);
    if (valeur === SAISIE_MANUELLE) return;
    const d = devisOptions.find((x) => x.id === valeur);
    if (!d) return;
    const nouvelleDebut = d.date_debut ? premierDuMois(d.date_debut) : debut;
    const nouvelleFin = d.date_fin ? premierDuMois(d.date_fin) : fin;
    const nouveauTotal = d.jours_signes ?? 0;
    setDebut(nouvelleDebut);
    setFin(nouvelleFin);
    setTotal(String(nouveauTotal));
    if (nouvelleDebut && nouvelleFin && nouvelleFin >= nouvelleDebut) {
      repartir(nouveauTotal, moisEntre(nouvelleDebut, nouvelleFin));
    }
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!projetId || mois.length === 0 || erreurValeurs || !equilibre) return;
    setSaving(true);
    const devisId = source !== SAISIE_MANUELLE ? source : null;
    const erreur = await sauverEngagement(
      {
        id: engagement?.id,
        projet_id: projetId,
        devis_id: devisId,
        source: devisId ? "devis" : "manuel",
        mois_debut: mois[0],
        mois_fin: mois[mois.length - 1],
        repartition: mois.map((m, i) => ({ mois: m, jours: repartitionNum[i] })),
      },
      engagements
    );
    setSaving(false);
    if (erreur) return toast.error(erreur);
    toast.success(modification ? "Jours à placer modifiés" : "Jours à placer ajoutés");
    onOpenChange(false);
    onSaved();
  }

  async function supprimer() {
    if (!engagement) return;
    const erreur = await supprimerEngagement(engagement.id);
    if (erreur) return toast.error(erreur);
    toast.success("Jours à placer supprimés");
    onOpenChange(false);
    onSaved();
  }

  const nomProjet = projets.find((p) => p.id === projetId)?.nom ?? "";

  return (
    <>
      <SidePanel
        open={open}
        onOpenChange={onOpenChange}
        title={modification ? "Modifier les jours à placer" : "Ajouter des jours à placer"}
        footer={
          <>
            {modification && (
              <Button type="button" variant="destructive" className="mr-auto" onClick={() => setConfirmerSuppression(true)}>
                Supprimer
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit" form="form-engagement" disabled={saving || !projetId || mois.length === 0 || !!erreurValeurs || !equilibre}>
              {saving ? "Enregistrement…" : modification ? "Enregistrer" : "Ajouter"}
            </Button>
          </>
        }
      >
        <form id="form-engagement" onSubmit={enregistrer} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Projet *</Label>
            <Select
              value={projetId}
              items={projets.filter((p) => projetPlacable(p) || p.id === projetId).map((p) => ({ value: p.id, label: p.nom }))}
              onValueChange={(v) => setProjetId(v ?? "")}
              disabled={modification}
            >
              <SelectTrigger className="w-full"><SelectValue placeholder="Choisir un projet" /></SelectTrigger>
              <SelectContent>
                {projets.filter((p) => projetPlacable(p) || p.id === projetId).map((p) => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Source</Label>
            <Select value={source} items={[{ value: SAISIE_MANUELLE, label: "Saisie manuelle" }, ...devisOptions.map((d) => ({ value: d.id, label: d.libelle }))]} onValueChange={(v) => choisirDevis(v ?? SAISIE_MANUELLE)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SAISIE_MANUELLE}>Saisie manuelle</SelectItem>
                {devisOptions.map((d) => <SelectItem key={d.id} value={d.id}>{d.libelle}</SelectItem>)}
              </SelectContent>
            </Select>
            {source !== SAISIE_MANUELLE && (
              <p className="text-xs text-muted-foreground">Pré-rempli depuis le devis. Tu peux ajuster.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="eng-debut">Du (mois) *</Label>
              <DatePicker id="eng-debut" value={debut} onChange={(v) => setDebut(v ? premierDuMois(v) : "")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="eng-fin">Au (mois) *</Label>
              <DatePicker id="eng-fin" value={fin} onChange={(v) => setFin(v ? premierDuMois(v) : "")} min={debut} invalid={!!debut && !!fin && fin < debut} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eng-total">Total (jours) *</Label>
            <div className="flex items-center gap-2">
              <Input id="eng-total" type="number" min={0} step={0.5} value={total} onChange={(e) => setTotal(e.target.value)} className="w-32" />
              <Button type="button" variant="outline" disabled={mois.length === 0 || totalNum <= 0} onClick={() => repartir(totalNum, mois)}>
                Répartir équitablement
              </Button>
            </div>
          </div>

          {mois.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <Label>Tout sur un seul mois</Label>
              <div className="flex items-center gap-2">
                <Select value={moisUnique} items={mois.map((m) => ({ value: m, label: libelleMois(m) }))} onValueChange={(v) => setMoisUnique(v ?? mois[0])}>
                  <SelectTrigger className="w-48" aria-label="Mois de placement"><SelectValue placeholder="Choisir un mois" /></SelectTrigger>
                  <SelectContent>
                    {mois.map((m) => <SelectItem key={m} value={m}>{libelleMois(m)}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" disabled={totalNum <= 0 || !moisUnique} onClick={() => toutSurUnMois(totalNum, mois, moisUnique)}>
                  Tout sur ce mois
                </Button>
              </div>
            </div>
          )}

          {mois.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label>Répartition par mois</Label>
              {mois.map((m) => {
                const poses = posesProjetMois(entrees, projetId, m);
                return (
                  <div key={m} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 flex-1 truncate text-sm capitalize">
                      {libelleMois(m)}
                      {poses > 0 && <span className="ml-2 text-xs text-muted-foreground">{poses} j déjà posés</span>}
                    </span>
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      aria-label={`Jours pour ${libelleMois(m)}`}
                      value={repartition[m] ?? ""}
                      onChange={(e) => setRepartition((r) => ({ ...r, [m]: e.target.value }))}
                      className="w-24"
                    />
                  </div>
                );
              })}
              <p className={`text-sm ${equilibre && !erreurValeurs ? "text-emerald-400" : "text-destructive"}`}>
                {erreurValeurs
                  ? erreurValeurs
                  : equilibre
                    ? `Réparti : ${sommeRepartie} j sur ${totalNum} j`
                    : sommeRepartie < totalNum
                      ? `Réparti : ${sommeRepartie} j sur ${totalNum} j · il reste ${totalNum - sommeRepartie} j à répartir`
                      : `Réparti : ${sommeRepartie} j sur ${totalNum} j · ${sommeRepartie - totalNum} j de trop`}
              </p>
            </div>
          )}
          {nomProjet && mois.length === 0 && (
            <p className="text-xs text-muted-foreground">Choisis la plage de mois pour répartir les jours.</p>
          )}
        </form>
      </SidePanel>

      <ConfirmDialog
        open={confirmerSuppression}
        onOpenChange={setConfirmerSuppression}
        title="Supprimer ces jours à placer ?"
        description="Les jours déjà posés restent en place. Seuls les jours non encore placés disparaissent du décompte."
        confirmLabel="Supprimer"
        destructive
        onConfirm={() => { setConfirmerSuppression(false); supprimer(); }}
      />
    </>
  );
}
