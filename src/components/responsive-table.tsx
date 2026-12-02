"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Tableau qui devient une carte par ligne sur mobile (≤ 860 px).
 * Chaque cellule reçoit son libellé (data-label) depuis l'en-tête de sa colonne.
 * Le style mobile est dans globals.css (.table-cards).
 */
export function ResponsiveTable({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    function label() {
      root!.querySelectorAll("table").forEach((table) => {
        const heads = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent?.trim() ?? "");
        table.querySelectorAll("tbody tr").forEach((tr) => {
          Array.from(tr.children).forEach((cell, i) => {
            if (cell.tagName !== "TD") return;
            const text = heads[i] ?? "";
            if (text && (cell as HTMLElement).dataset.label !== text) {
              (cell as HTMLElement).dataset.label = text;
            }
          });
        });
      });
    }

    label();
    const observer = new MutationObserver(label);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("table-cards", className)}>
      {children}
    </div>
  );
}
