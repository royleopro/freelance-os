"use client";

import { useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Amount } from "@/components/amount";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePrivacyMode } from "@/lib/privacy-context";
import { formatEuro } from "@/lib/format";

/** Montants d'un mois de la période (une seule source : même données que le CA mensuel). */
export interface MoisCumul {
  xKey: string;
  libelle: string;
  titre: string;
  paye: number;
  facture: number;
  signe: number;
  previsionnel: number;
  objectif: number;
  /** CA payé du mois équivalent de la période précédente, null si elle n'existe pas dans les données. */
  payePrec: number | null;
}

interface Props {
  mois: MoisCumul[];
  /** Nombre de mois écoulés de la période, mois en cours inclus (0 à n). */
  nEcoules: number;
  prevDispo: boolean;
  prevLabel: string;
  label: string;
}

interface Ligne {
  xKey: string;
  libelle: string;
  titre: string;
  ecoule: boolean;
  payeCum: number | null;
  acq: number | null;
  avec: number | null;
  prec: number | null;
  obj: number;
}

/** Plafond « rond » au-dessus de la plus haute valeur (axe Y commun). */
function plafondRond(v: number): number {
  if (v <= 0) return 1000;
  const cible = v * 1.08;
  const puissance = Math.pow(10, Math.floor(Math.log10(cible)));
  for (const f of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    if (f * puissance >= cible) return f * puissance;
  }
  return 10 * puissance;
}

const formatK = (v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(Math.round(v)));

/** Somme glissante mois après mois. */
function cuml(valeurs: number[]): number[] {
  let t = 0;
  return valeurs.map((v) => (t += v));
}

export function CaCumuleChart({ mois, nEcoules, prevDispo, prevLabel, label }: Props) {
  const { isHidden } = usePrivacyMode();
  const n = mois.length;
  const passe = nEcoules >= n;
  const dernier = nEcoules - 1; // mois en cours (dernier mois écoulé)

  const { lignes, yMax, titre, sousTitre, base, acqFin, avecFin } = useMemo(() => {
    const payeCum = cuml(mois.map((m) => m.paye));
    const objCum = cuml(mois.map((m) => m.objectif));
    const precCum = prevDispo ? cuml(mois.map((m) => m.payePrec ?? 0)) : null;

    const baseV = nEcoules > 0 ? payeCum[dernier] : 0;
    const leftAcq = nEcoules > 0 ? mois[dernier].facture + mois[dernier].signe : 0;
    const leftPrev = nEcoules > 0 ? mois[dernier].previsionnel : 0;

    // Mois à venir : facturé + signé vont dans « Acquis », le prévisionnel dans « Avec le prévisionnel ».
    // Le reste du mois en cours est compté au premier mois à venir.
    const incAcq = mois.map((m, k) => (k < nEcoules ? 0 : m.facture + m.signe + (k === nEcoules ? leftAcq : 0)));
    const incPrev = mois.map((m, k) => (k < nEcoules ? 0 : m.previsionnel + (k === nEcoules ? leftPrev : 0)));
    const acqCum = cuml(incAcq);
    const avecCum = cuml(incAcq.map((v, k) => v + incPrev[k]));
    const rows: Ligne[] = mois.map((m, k) => {
      const ecoule = k < nEcoules;
      const commun: Omit<Ligne, "acq" | "avec" | "payeCum"> = {
        xKey: m.xKey,
        libelle: m.libelle,
        titre: m.titre,
        ecoule,
        prec: precCum ? precCum[k] : null,
        obj: objCum[k],
      };
      if (ecoule) {
        return {
          ...commun,
          payeCum: payeCum[k],
          acq: !passe && k === dernier ? baseV : null,
          avec: !passe && k === dernier ? baseV : null,
        };
      }
      return {
        ...commun,
        payeCum: null,
        acq: passe ? null : baseV + acqCum[k],
        avec: passe ? null : baseV + avecCum[k],
      };
    });

    const valeurs: number[] = [];
    for (const r of rows) {
      for (const v of [r.payeCum, r.acq, r.avec, r.prec, r.obj]) if (v !== null) valeurs.push(v);
    }
    const yMaxV = plafondRond(Math.max(0, ...valeurs));

    const objFinV = objCum[n - 1];
    const acqFinV = passe ? payeCum[n - 1] : baseV + acqCum[n - 1];
    const avecFinV = passe ? payeCum[n - 1] : baseV + avecCum[n - 1];

    // Titre et sous-titre
    let tTitre: string;
    let tSous: string;
    if (passe) {
      tTitre = prevDispo ? "CA payé cumulé vs période précédente et objectif" : "CA payé cumulé vs objectif";
      const pay = payeCum[dernier];
      const ref = prevDispo && precCum ? precCum[dernier] : objCum[dernier];
      const ecart = pay - ref;
      const pct = objCum[dernier] > 0 ? Math.round((pay / objCum[dernier]) * 100) : 0;
      tSous = `À fin ${mois[dernier].titre.toLowerCase()} : ${formatEuro(Math.abs(ecart))} ${ecart >= 0 ? "au-dessus" : "en dessous"} ${prevDispo ? `de ${prevLabel} à la même date` : "du rythme de l'objectif"} · ${pct} % de l'objectif cumulé`;
    } else {
      tTitre = "CA cumulé : payé et projection";
      const depart = nEcoules > 0 ? `Aujourd'hui : ${formatEuro(baseV)} payé` : `Au départ : ${formatEuro(0)} payé`;
      tSous = `${depart} · fin de période : ${formatEuro(acqFinV)} acquis (payé, facturé, signé), ${formatEuro(avecFinV)} avec le prévisionnel (objectif ${formatEuro(objFinV)})`;
    }

    return {
      lignes: rows,
      yMax: yMaxV,
      titre: tTitre,
      sousTitre: tSous,
      base: baseV,
      acqFin: acqFinV,
      avecFin: avecFinV,
    };
  }, [mois, nEcoules, prevDispo, prevLabel, dernier, passe, n]);

  const libelleParCle = useMemo(() => new Map(mois.map((m) => [m.xKey, m.libelle])), [mois]);
  const cleCourante = nEcoules > 0 ? mois[dernier].xKey : null;
  const decalage = avecFin - acqFin;
  const ecartProche = !passe && yMax > 0 && decalage / yMax < 0.05;

  return (
    <Card className="desk:col-span-8">
      <CardHeader>
        <CardTitle className="font-heading text-xl font-medium">{titre}</CardTitle>
        <CardDescription>{sousTitre}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {passe ? (
            <>
              <Legende couleur="var(--chart-1)" trait="plein">{label}</Legende>
              {prevDispo && <Legende couleur="var(--muted-foreground)" trait="tirets">Période précédente</Legende>}
              <Legende couleur="var(--foreground)" trait="pointille">Objectif</Legende>
            </>
          ) : (
            <>
              <Legende couleur="var(--chart-1)" trait="plein">CA payé</Legende>
              <Legende couleur="var(--chart-2)" trait="plein">Acquis : + facturé et signé</Legende>
              <Legende couleur="var(--chart-3)" trait="tirets">Avec le prévisionnel</Legende>
              {prevDispo && <Legende couleur="var(--muted-foreground)" trait="tirets">Période précédente</Legende>}
              <Legende couleur="var(--foreground)" trait="pointille">Objectif</Legende>
            </>
          )}
        </ul>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={lignes} margin={{ top: 16, right: passe ? 8 : 88, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="xKey"
                axisLine={false}
                tickLine={false}
                tick={(p) => {
                  const actuel = p.payload.value === cleCourante;
                  return (
                    <text x={Number(p.x)} y={Number(p.y) + 12} textAnchor="middle" fontSize={12} fontWeight={actuel ? 700 : 400} fill={actuel ? "var(--foreground)" : "var(--muted-foreground)"}>
                      {libelleParCle.get(p.payload.value) ?? ""}
                    </text>
                  );
                }}
              />
              <YAxis
                domain={[0, yMax]}
                axisLine={false}
                tickLine={false}
                width={56}
                tick={(p) => (
                  <text x={p.x} y={p.y} dy={4} textAnchor="end" fontSize={12} fill="var(--muted-foreground)" style={{ filter: isHidden ? "blur(6px)" : undefined }}>
                    {formatK(Number(p.payload.value))}
                  </text>
                )}
              />
              <Tooltip
                cursor={{ stroke: "var(--border)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const r = payload[0].payload as Ligne;
                  const elems: Array<[string, number | null]> = [];
                  if (passe || r.ecoule) {
                    elems.push(["Cette période", r.payeCum]);
                    if (prevDispo) elems.push(["Période préc.", r.prec]);
                    elems.push(["Objectif", r.obj]);
                    if (r.payeCum !== null) elems.push(["Écart vs objectif", r.payeCum - r.obj]);
                    if (passe && prevDispo && r.payeCum !== null && r.prec !== null) elems.push(["Écart vs préc.", r.payeCum - r.prec]);
                  } else {
                    elems.push(["CA payé aujourd'hui", base]);
                    elems.push(["Acquis (facturé + signé)", r.acq]);
                    elems.push(["Avec le prévisionnel", r.avec]);
                    if (prevDispo) elems.push(["Période préc.", r.prec]);
                    elems.push(["Objectif", r.obj]);
                    if (r.acq !== null) elems.push(["Écart (acquis) vs objectif", r.acq - r.obj]);
                  }
                  return (
                    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
                      <p className="mb-1 font-medium">Fin {r.titre}</p>
                      <ul className="flex flex-col gap-0.5">
                        {elems.map(([nom, v]) =>
                          v === null ? null : (
                            <li key={nom} className="flex justify-between gap-4 text-muted-foreground">
                              <span>{nom}</span>
                              <span className="tabular-nums text-foreground"><Amount value={v} /></span>
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  );
                }}
              />

              <Area type="monotone" dataKey="payeCum" name="CA payé" stroke="var(--chart-1)" strokeWidth={3} fill="var(--chart-1)" fillOpacity={0.12} connectNulls={false}
                dot={(p) => (p.index === dernier && !passe ? <circle key={p.index} cx={p.cx} cy={p.cy} r={4} fill="var(--card)" stroke="var(--chart-1)" strokeWidth={2} /> : <g key={p.index} />)} />
              <Line type="linear" dataKey="acq" name="Acquis" stroke="var(--chart-2)" strokeWidth={2.25} connectNulls={false} dot={(p) => finDeCourbe(p, lignes.length, passe, "var(--chart-2)", acqFin, avecFin, yMax, ecartProche, "bas", isHidden)} />
              <Line type="linear" dataKey="avec" name="Avec le prévisionnel" stroke="var(--chart-3)" strokeWidth={2.25} strokeDasharray="5 4" connectNulls={false} dot={(p) => finDeCourbe(p, lignes.length, passe, "var(--chart-3)", acqFin, avecFin, yMax, ecartProche, "haut", isHidden)} />
              {prevDispo && <Line type="monotone" dataKey="prec" name="Période précédente" stroke="var(--muted-foreground)" strokeWidth={2} strokeDasharray="5 5" dot={false} />}
              <Line type="monotone" dataKey="obj" name="Objectif" stroke="var(--foreground)" strokeOpacity={0.8} strokeWidth={1.5} strokeDasharray="1.5 4" strokeLinecap="round" dot={false} />

              {!passe && nEcoules > 0 && cleCourante && (
                <ReferenceLine x={cleCourante} stroke="var(--muted-foreground)" strokeDasharray="3 3" label={{ value: "Aujourd'hui", position: "insideTopLeft", fill: "var(--muted-foreground)", fontSize: 11 }} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function Legende({ couleur, trait, children }: { couleur: string; trait: "plein" | "tirets" | "pointille"; children: React.ReactNode }) {
  const style: React.CSSProperties =
    trait === "plein"
      ? { background: couleur, height: 2 }
      : { borderTop: `2px ${trait === "tirets" ? "dashed" : "dotted"} ${couleur}`, background: "transparent", height: 0 };
  return (
    <li className="flex items-center gap-1.5">
      <span className="inline-block w-4" style={style} aria-hidden />
      {children}
    </li>
  );
}

/** Montant écrit à droite du dernier point (courbes « Acquis » et « Avec le prévisionnel »). */
function finDeCourbe(
  p: { cx?: number; cy?: number; index?: number; value?: unknown },
  total: number,
  passe: boolean,
  couleur: string,
  acqFin: number,
  avecFin: number,
  yMax: number,
  proche: boolean,
  position: "haut" | "bas",
  masque: boolean
) {
  if (passe || p.index !== total - 1 || p.cx === undefined || p.cy === undefined) return <g key={`vide-${p.index}`} />;
  const valeur = position === "haut" ? avecFin : acqFin;
  const decalageTexte = proche ? (position === "haut" ? -9 : 12) : 4;
  return (
    <g key={`fin-${couleur}`}>
      <circle cx={p.cx} cy={p.cy} r={3.5} fill={couleur} />
      <text x={p.cx + 8} y={p.cy + decalageTexte} fontSize={12} fontWeight={600} fill={couleur} style={{ filter: masque ? "blur(6px)" : undefined }}>
        {formatEuro(valeur)}
      </text>
    </g>
  );
}
