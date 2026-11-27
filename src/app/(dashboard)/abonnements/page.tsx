import { redirect } from "next/navigation";

/** Ancienne route « Abonnements » : la page s'appelle désormais Trésorerie (lot 6). */
export default function AbonnementsRedirect() {
  redirect("/tresorerie");
}
