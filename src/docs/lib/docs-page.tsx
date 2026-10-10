import type { ReactNode } from "react";

/** Page Docs sans gabarit par défaut : seul le contenu MDX est rendu. */
export function FondationsPage({ children }: { children?: ReactNode }) {
  return <div className="mx-auto max-w-5xl space-y-6 p-6">{children}</div>;
}
