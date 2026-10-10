import type { ReactNode } from "react";

/** Conteneur de doc : n'utilise que des tokens sémantiques. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-border bg-card p-4 ${className}`}>{children}</div>;
}

export function Mono({ children }: { children: ReactNode }) {
  return <code className="font-mono text-xs text-muted-foreground break-all">{children}</code>;
}
