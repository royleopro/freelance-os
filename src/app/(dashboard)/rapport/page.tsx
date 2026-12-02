import { redirect } from "next/navigation";

/** Ancienne route « Rapport » : remplacée par Statistiques (lot 8). */
export default function RapportRedirect() {
  redirect("/statistiques");
}
