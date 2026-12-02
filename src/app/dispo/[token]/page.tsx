// Page client publique : aucune authentification. Les données viennent uniquement de la fonction SQL dispo_publique,
// qui ne renvoie que les jours du projet du jeton et les créneaux « indisponibles », sans motif.
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { bornesMois, estWeekend, formatJours, grilleMois } from "@/lib/calendrier";

type Creneau = "jour" | "matin" | "apres_midi";
type Lieu = "presentiel" | "distance";

interface JourClient {
  date: string;
  creneau: Creneau;
  lieu: Lieu;
}

interface IndispoClient {
  date: string;
  creneau: Creneau;
}

interface ReponseDispo {
  client: string;
  projet: string;
  jours: JourClient[];
  indisponibles: IndispoClient[];
}

const JOURS_SEMAINE = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

function moisValide(valeur: string | undefined): string {
  if (valeur && /^\d{4}-\d{2}$/.test(valeur)) return `${valeur}-01`;
  return new Date().toISOString().slice(0, 7) + "-01";
}

function decalerMois(iso: string, sens: -1 | 1): string {
  const [y, m] = iso.split("-").map(Number);
  const cible = new Date(Date.UTC(y, m - 1 + sens, 1));
  return `${cible.getUTCFullYear()}-${String(cible.getUTCMonth() + 1).padStart(2, "0")}`;
}

function libelleLieu(lieu: Lieu) {
  return lieu === "presentiel" ? "Présentiel" : "À distance";
}

export default async function DispoPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ mois?: string }>;
}) {
  const { token } = await params;
  const { mois } = await searchParams;
  const debutMois = moisValide(mois);
  const { debut, fin } = bornesMois(debutMois);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dispo_publique", { p_token: token, p_debut: debut, p_fin: fin });
  if (error) throw error;
  if (!data) notFound();

  const reponse = data as ReponseDispo;
  const mesJours = reponse.jours;
  const indispo = reponse.indisponibles;
  const grille = grilleMois(debutMois);
  const total = mesJours.reduce((s, j) => s + (j.creneau === "jour" ? 1 : 0.5), 0);
  const moisLibelle = new Date(debutMois + "T12:00:00Z").toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

  const estIndispo = (date: string, creneau: Creneau) =>
    indispo.some((i) => i.date === date && (i.creneau === "jour" || i.creneau === creneau));

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Disponibilités</p>
        <h1 className="text-2xl font-semibold">Disponibilités de {reponse.client || reponse.projet}</h1>
        <p className="text-sm text-muted-foreground">{formatJours(total)} dédiés à {reponse.client || reponse.projet} en {moisLibelle}</p>
      </header>

      <nav className="flex items-center gap-2">
        <Link href={`?mois=${decalerMois(debutMois, -1)}`} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary">‹ Mois précédent</Link>
        <span className="min-w-40 text-center font-medium capitalize">{moisLibelle}</span>
        <Link href={`?mois=${decalerMois(debutMois, 1)}`} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary">Mois suivant ›</Link>
      </nav>

      <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span className="inline-block size-3 rounded-sm border-l-2 border-l-chart-1 bg-chart-1/15" /> Jours dédiés à vous</li>
        <li className="flex items-center gap-2"><span className="inline-block size-3 rounded-sm" style={{ backgroundImage: "repeating-linear-gradient(135deg, var(--border) 0 4px, transparent 4px 8px)" }} /> Indisponible</li>
        <li>Présentiel · À distance</li>
      </ul>

      <section className="rounded-xl border border-border p-3">
        <div className="mb-2 grid grid-cols-7 gap-2 text-xs text-muted-foreground">
          {JOURS_SEMAINE.map((j) => <span key={j} className="px-1">{j}</span>)}
        </div>
        <div className="flex flex-col gap-2">
          {grille.map((semaine) => (
            <div key={semaine[0]} className="grid grid-cols-7 gap-2">
              {semaine.map((date) => {
                const dansMois = date.slice(0, 7) === debutMois.slice(0, 7);
                const weekend = estWeekend(date);
                const journee = mesJours.find((j) => j.date === date && j.creneau === "jour");
                const matin = mesJours.find((j) => j.date === date && j.creneau === "matin");
                const apresMidi = mesJours.find((j) => j.date === date && j.creneau === "apres_midi");
                const indispoJour = estIndispo(date, "jour");
                return (
                  <div
                    key={date}
                    className={[
                      "flex min-h-20 flex-col gap-1 rounded-lg border p-1.5",
                      weekend ? "border-dashed border-border/60" : "border-border",
                      !dansMois && "opacity-40",
                    ].join(" ")}
                  >
                    <span className="text-xs tabular-nums text-muted-foreground">{Number(date.slice(8, 10))}</span>
                    {journee && <Bande libelle={`Pour vous · ${libelleLieu(journee.lieu)}`} />}
                    {!journee && indispoJour && <Hachures />}
                    {!journee && !indispoJour && (
                      <>
                        {matin ? <Bande libelle={`Pour vous · ${libelleLieu(matin.lieu)}`} /> : estIndispo(date, "matin") ? <Hachures /> : null}
                        {apresMidi ? <Bande libelle={`Pour vous · ${libelleLieu(apresMidi.lieu)}`} /> : estIndispo(date, "apres_midi") ? <Hachures /> : null}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Lecture seule. Les week-ends et les jours sans mention sont libres ou non communiqués.
      </p>
    </main>
  );
}

function Bande({ libelle }: { libelle: string }) {
  return (
    <div className="truncate rounded-md border-l-2 border-l-chart-1 bg-chart-1/15 px-1.5 py-0.5 text-xs">{libelle}</div>
  );
}

function Hachures() {
  return (
    <div
      className="rounded-md px-1.5 py-0.5 text-xs text-muted-foreground"
      style={{ backgroundImage: "repeating-linear-gradient(135deg, var(--border) 0 4px, transparent 4px 8px)" }}
    >
      Indisponible
    </div>
  );
}
