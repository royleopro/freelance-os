"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Abonnement, Parametre, ProjetType, TransactionCA } from "@/lib/types";
import { varCouleurProjet } from "@/lib/projet-couleur";
import { formatEuro } from "@/lib/format";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/states";
import { DetailDialog } from "@/components/detail-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { AbonnementPanel } from "./abonnement-panel";
import { TresorerieProjection, type ProjetCouleur } from "./tresorerie-projection";
import { TresorerieEncaissements, ETAT_LABEL, ETAT_SUIVANT, echeanceAujourdhui } from "./tresorerie-encaissements";
import { TresorerieFrais } from "./tresorerie-frais";
import {
  HORIZON,
  caASigner,
  categoriesFrais,
  coutMensuel,
  construireMois,
  projeter,
  salaireViable,
} from "./tresorerie-model";
import { cn } from "@/lib/utils";

const SALAIRE_MAX = 3500;
const TAUX_URSSAF_DEFAUT = 0.256;

/** Trésorerie : scénario, projection sur 12 mois, encaissements à venir, frais fixes (maquette). */
export default function TresoreriePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abonnements, setAbonnements] = useState<Abonnement[]>([]);
  const [transactions, setTransactions] = useState<TransactionCA[]>([]);
  const [parametres, setParametres] = useState<Parametre[]>([]);
  const [projets, setProjets] = useState<{ id: string; nom: string; couleur: string | null; type: ProjetType; icone: string | null }[]>([]);
  const [devisNoms, setDevisNoms] = useState<Record<string, string>>({});

  const [salaire, setSalaire] = useState(2000);
  const [inclurePrev, setInclurePrev] = useState(false);

  const [panneau, setPanneau] = useState<{ ouvert: boolean; abo: Abonnement | null }>({ ouvert: false, abo: null });
  const [dialogAbos, setDialogAbos] = useState(false);
  const [aSupprimer, setASupprimer] = useState<Abonnement | null>(null);
  const [retourDialogue, setRetourDialogue] = useState(false);
  const [ouverture, setOuverture] = useState(0);

  const [maintenant] = useState(() => new Date());
  const [aujourdhui] = useState(() => echeanceAujourdhui());

  const fetchData = useCallback(async () => {
    try {
      const supabase = createClient();
      const [projRes, devisRes, aboRes, txRes, paramRes] = await Promise.all([
        supabase.from("projets").select("id, nom, couleur, type, icone"),
        supabase.from("devis").select("id, libelle"),
        supabase.from("abonnements").select("*").order("created_at", { ascending: true }),
        supabase.from("transactions_ca").select("*"),
        supabase.from("parametres").select("*"),
      ]);
      const erreur = projRes.error || devisRes.error || aboRes.error || txRes.error || paramRes.error;
      if (erreur) {
        setError("Impossible de charger la trésorerie.");
        return;
      }
      setProjets((projRes.data as { id: string; nom: string; couleur: string | null; type: ProjetType; icone: string | null }[]) ?? []);
      setDevisNoms(Object.fromEntries(((devisRes.data as { id: string; libelle: string }[]) ?? []).map((d) => [d.id, d.libelle])));
      setAbonnements((aboRes.data as Abonnement[]) ?? []);
      setTransactions((txRes.data as TransactionCA[]) ?? []);
      setParametres((paramRes.data as Parametre[]) ?? []);
      setError(null);
    } catch {
      setError("Impossible de charger la trésorerie.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchData());
  }, [fetchData]);

  const getParam = useCallback((cle: string) => parametres.find((p) => p.cle === cle)?.valeur ?? "", [parametres]);

  const frais = useMemo(() => abonnements.reduce((s, a) => s + coutMensuel(a), 0), [abonnements]);
  const depart = parseFloat(getParam("solde_compte_pro")) || 0;
  const taux = parseFloat(getParam("taux_urssaf")) || TAUX_URSSAF_DEFAUT;

  const mois = useMemo(() => construireMois(transactions, maintenant), [transactions, maintenant]);
  const lignes = useMemo(() => projeter(mois, depart, taux, frais, salaire, inclurePrev), [mois, depart, taux, frais, salaire, inclurePrev]);
  const viable = useMemo(() => salaireViable(mois, depart, taux, frais, inclurePrev), [mois, depart, taux, frais, inclurePrev]);
  const aSigner = useMemo(() => caASigner(mois, depart, taux, frais, salaire, inclurePrev), [mois, depart, taux, frais, salaire, inclurePrev]);
  const categories = useMemo(() => categoriesFrais(abonnements), [abonnements]);

  const projetsCouleur: ProjetCouleur[] = useMemo(
    () => projets.map((p) => ({ id: p.id, nom: p.nom, couleur: varCouleurProjet(p) })),
    [projets]
  );

  const dues = useMemo(() => transactions.filter((t) => t.statut !== "paye"), [transactions]);

  // ───── Actions : paiements ─────
  async function avancer(t: TransactionCA) {
    const suivant = ETAT_SUIVANT[t.statut];
    if (!suivant) return;
    const avant: Pick<TransactionCA, "statut" | "date_paiement"> = { statut: t.statut, date_paiement: t.date_paiement };
    const maj: Pick<TransactionCA, "statut" | "date_paiement"> = suivant === "paye" ? { statut: suivant, date_paiement: aujourdhui } : { statut: suivant, date_paiement: t.date_paiement };
    const { error: err } = await createClient().from("transactions_ca").update(maj).eq("id", t.id);
    if (err) {
      toast.error("Erreur", { description: "Impossible de changer le statut." });
      return;
    }
    setTransactions((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...maj } : x)));
    toast.success(`« ${t.libelle || "Paiement"} » passé en ${ETAT_LABEL[suivant]}`, {
      action: {
        label: "Annuler",
        onClick: async () => {
          await createClient().from("transactions_ca").update(avant).eq("id", t.id);
          setTransactions((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...avant } : x)));
        },
      },
    });
  }

  // ───── Actions : abonnements ─────
  async function synchroniserFrais(liste: Abonnement[]) {
    const total = liste.reduce((s, a) => s + coutMensuel(a), 0);
    await createClient().from("parametres").upsert({
      cle: "frais_mensuels_fixes",
      valeur: String(Math.round(total * 100) / 100),
      updated_at: new Date().toISOString(),
    });
  }

  async function basculerActif(abo: Abonnement, actif: boolean) {
    const { error: err } = await createClient().from("abonnements").update({ actif }).eq("id", abo.id);
    if (err) return toast.error("Erreur de sauvegarde");
    const liste = abonnements.map((a) => (a.id === abo.id ? { ...a, actif } : a));
    setAbonnements(liste);
    await synchroniserFrais(liste);
  }

  async function supprimerAbonnement() {
    if (!aSupprimer) return;
    const { error: err } = await createClient().from("abonnements").delete().eq("id", aSupprimer.id);
    if (err) {
      toast.error("Erreur de suppression");
    } else {
      const liste = abonnements.filter((a) => a.id !== aSupprimer.id);
      setAbonnements(liste);
      await synchroniserFrais(liste);
      toast.success("Abonnement supprimé");
    }
    setASupprimer(null);
    retourner();
  }

  /** Revient à la liste des abonnements si l'action en venait. */
  function retourner() {
    if (retourDialogue) {
      setRetourDialogue(false);
      setDialogAbos(true);
    }
  }

  function ouvrirEdition(abo: Abonnement | null, depuisDialogue: boolean) {
    if (depuisDialogue) {
      setDialogAbos(false);
      setRetourDialogue(true);
    }
    setOuverture((n) => n + 1);
    setPanneau({ ouvert: true, abo });
  }

  function fermerPanneau(ouvert: boolean) {
    setPanneau((p) => ({ ...p, ouvert }));
    if (!ouvert) retourner();
  }

  function enregistrerAbonnement(abo: Abonnement, creation: boolean) {
    const liste = creation ? [...abonnements, abo] : abonnements.map((a) => (a.id === abo.id ? abo : a));
    setAbonnements(liste);
    void synchroniserFrais(liste);
    toast.success(creation ? "Abonnement ajouté" : "Abonnement modifié");
  }

  // ───── Rendu ─────
  if (loading) {
    return (
      <>
        <PageHeader title="Trésorerie" />
        <div className="grid grid-cols-1 gap-4 desk:grid-cols-12">
          <Skeleton className="h-96 rounded-xl desk:col-span-4" />
          <Skeleton className="h-96 rounded-xl desk:col-span-8" />
          <Skeleton className="h-72 rounded-xl desk:col-span-12" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Trésorerie" />
        <ErrorState description={error} onRetry={() => { setLoading(true); fetchData(); }} />
      </>
    );
  }

  const fin6 = mois[5];
  const ecart = salaire - viable;
  const nbActifs = abonnements.filter((a) => a.actif).length;
  const premier = mois[0];
  const dernierMois = mois[HORIZON - 1];

  return (
    <>
      <PageHeader title="Trésorerie" />

      <div className="grid grid-cols-1 gap-4 desk:grid-cols-12">
        {/* ───── Scénario ───── */}
        <Card className="desk:col-span-4">
          <CardHeader>
            <CardTitle className="font-heading text-xl font-medium">Scénario</CardTitle>
            <CardDescription>Ces deux réglages pilotent le graphique et les montants.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="salaire-simule">Salaire net mensuel simulé</Label>
              <div className="relative">
                <Input
                  id="salaire-simule"
                  inputMode="numeric"
                  autoComplete="off"
                  value={String(salaire)}
                  onChange={(e) => setSalaire(Math.max(0, Math.min(99999, parseInt(e.target.value.replace(/\D/g, "")) || 0)))}
                  className="pr-10 tabular-nums"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground" aria-hidden>€</span>
              </div>
              <div className="relative pt-7">
                <div className="pointer-events-none absolute top-0 flex -translate-x-1/2 flex-col items-center text-xs text-muted-foreground" style={{ left: `${Math.min(100, (viable / SALAIRE_MAX) * 100)}%` }}>
                  <span>viable</span>
                  <span className="h-2 w-px bg-muted-foreground" aria-hidden />
                </div>
                <input
                  type="range"
                  min={0}
                  max={SALAIRE_MAX}
                  step={50}
                  value={Math.min(salaire, SALAIRE_MAX)}
                  onChange={(e) => setSalaire(Number(e.target.value))}
                  aria-label="Salaire simulé"
                  className="w-full accent-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-sm">Inclure le prévisionnel</span>
                <small className="text-xs text-muted-foreground">Paiements pas encore signés que tu comptes recevoir (client récurrent…)</small>
              </div>
              <Switch checked={inclurePrev} onCheckedChange={(v) => setInclurePrev(Boolean(v))} aria-label="Inclure le prévisionnel" />
            </div>

            <div className="border-t border-border pt-5">
              <h3 className="font-heading text-lg font-medium">Salaire viable sur 6 mois</h3>
              <p className="text-sm text-muted-foreground">Salaire max pour finir à 0 € en {fin6?.long}{inclurePrev ? " (avec prévisionnel)" : ""}</p>
              <p className="mt-2 font-heading text-3xl font-semibold tabular-nums"><Amount value={viable} /></p>
            </div>

            <div className="border-t border-border pt-5">
              <h3 className="font-heading text-lg font-medium">À signer d&apos;ici 6 mois</h3>
              <p className="text-sm text-muted-foreground">Pour conserver le salaire simulé</p>
              <p className="mt-2 font-heading text-3xl font-semibold tabular-nums"><Amount value={aSigner} /></p>
            </div>

            <div
              role="status"
              className={cn("rounded-lg px-3 py-2 text-sm", ecart > 0 ? "bg-warning/15 text-warning" : "bg-success/15 text-success")}
            >
              {ecart > 0
                ? <><Amount value={ecart} /> au-dessus du salaire viable</>
                : <>Dans la limite : marge de <Amount value={-ecart} /> par mois</>}
            </div>
          </CardContent>
        </Card>

        {/* ───── Projection ───── */}
        <Card className="desk:col-span-8">
          <CardHeader>
            <CardTitle className="font-heading text-xl font-medium">Projection de trésorerie</CardTitle>
            <CardDescription>
              {`${HORIZON} prochains mois, de ${premier?.long} à ${dernierMois?.long}${inclurePrev ? " · prévisionnel inclus" : " · hors prévisionnel"}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TresorerieProjection mois={mois} lignes={lignes} inclurePrev={inclurePrev} depart={depart} projets={projetsCouleur} />
          </CardContent>
        </Card>

        {/* ───── Encaissements à venir ───── */}
        <Card className="desk:col-span-12">
          <CardHeader>
            <CardTitle className="font-heading text-xl font-medium">Encaissements à venir</CardTitle>
            <CardDescription>Tous les paiements non encaissés, tous projets.</CardDescription>
          </CardHeader>
          <CardContent>
            <TresorerieEncaissements
              transactions={dues}
              projets={projetsCouleur}
              devisNoms={devisNoms}
              aujourdhui={aujourdhui}
              onAvancer={avancer}
            />
          </CardContent>
        </Card>

        {/* ───── Frais fixes ───── */}
        <Card className="desk:col-span-12">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle className="font-heading text-xl font-medium">Frais fixes</CardTitle>
                <CardDescription>{`${nbActifs} abonnement${nbActifs > 1 ? "s" : ""} actif${nbActifs > 1 ? "s" : ""}`}</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => ouvrirEdition(null, false)}><Plus /> Ajouter un abonnement</Button>
                <Button variant="ghost" size="icon" aria-label="Voir le détail des abonnements" onClick={() => setDialogAbos(true)}><Eye /></Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <TresorerieFrais categories={categories} mensuel={frais} />
          </CardContent>
        </Card>
      </div>

      {/* Détail des abonnements (consultation) */}
      <DetailDialog
        open={dialogAbos}
        onOpenChange={setDialogAbos}
        title="Abonnements"
        className="max-w-3xl"
        description={`${abonnements.length} abonnements · ${formatEuro(frais)} par mois · ${formatEuro(frais * 12)} par an`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 font-normal">Nom</th>
                <th className="py-2 font-normal">Catégorie</th>
                <th className="py-2 font-normal">Périodicité</th>
                <th className="py-2 text-right font-normal">Mensuel</th>
                <th className="py-2 font-normal">Actif</th>
                <th className="py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {abonnements.map((a) => (
                <tr key={a.id} className={cn("border-b border-border", !a.actif && "text-muted-foreground")}>
                  <td className="py-2">{a.nom}</td>
                  <td className="py-2">{a.categorie ?? "Divers"}</td>
                  <td className="py-2">{a.periodicite === "annuel" ? "Annuelle" : "Mensuelle"}</td>
                  <td className="py-2 text-right tabular-nums">
                    <Amount value={coutMensuel({ ...a, actif: true })} />
                    {a.periodicite === "annuel" && <div className="text-xs text-muted-foreground">{formatEuro(a.montant)} / an</div>}
                  </td>
                  <td className="py-2">
                    <Switch checked={a.actif} onCheckedChange={(v) => basculerActif(a, Boolean(v))} aria-label={`Actif : ${a.nom}`} />
                  </td>
                  <td className="py-2">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Modifier ${a.nom}`} onClick={() => ouvrirEdition(a, true)}><Pencil /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Supprimer ${a.nom}`} onClick={() => { setDialogAbos(false); setRetourDialogue(true); setASupprimer(a); }}><Trash2 /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="py-2 font-medium">Total actif</td>
                <td className="py-2 text-right font-medium tabular-nums"><Amount value={frais} /></td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </DetailDialog>

      <AbonnementPanel
        key={ouverture}
        abonnement={panneau.abo}
        open={panneau.ouvert}
        onOpenChange={fermerPanneau}
        onSaved={enregistrerAbonnement}
      />

      <ConfirmDialog
        open={aSupprimer !== null}
        onOpenChange={(o) => {
          if (!o) {
            setASupprimer(null);
            retourner();
          }
        }}
        title="Supprimer cet abonnement ?"
        description="Cette action ne peut pas être annulée."
        confirmLabel="Supprimer"
        destructive
        onConfirm={supprimerAbonnement}
      />

    </>
  );
}
