import type { Devis, TransactionCA } from "@/lib/types";

/** TJM d'un devis : montant total ÷ jours signés. null si le devis n'a pas de jours. */
export function tjmDevis(d: Pick<Devis, "montant_total" | "jours_signes">): number | null {
  return d.jours_signes > 0 ? d.montant_total / d.jours_signes : null;
}

export interface JoursFactures {
  /** Jours facturés : chaque paiement encaissé ÷ TJM de son devis. */
  jours: number;
  /** Montant encaissé rattaché à un devis (dénominateur du TJM réel). */
  montant: number;
  /** Paiements sans devis exploitable : exclus du calcul, à signaler. */
  sansDevis: TransactionCA[];
}

/**
 * Jours facturés d'une liste de paiements encaissés (statut « paye », datés de date_paiement).
 * Chaque paiement vaut montant ÷ TJM de son devis : un devis de 7 j à 2 800 € (400 €/j)
 * payé 2 000 € vaut 5 j.
 */
export function joursFactures(paiements: TransactionCA[], devis: Devis[]): JoursFactures {
  const parId = new Map(devis.map((d) => [d.id, d]));
  let jours = 0;
  let montant = 0;
  const sansDevis: TransactionCA[] = [];

  for (const t of paiements) {
    const d = t.devis_id ? parId.get(t.devis_id) : undefined;
    const tjm = d ? tjmDevis(d) : null;
    if (!tjm) {
      sansDevis.push(t);
      continue;
    }
    jours += t.montant / tjm;
    montant += t.montant;
  }

  return { jours, montant, sansDevis };
}
