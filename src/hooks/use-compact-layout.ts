"use client";

import { useSyncExternalStore } from "react";

/**
 * Mise en page « compacte » (≤ 860 px) : barre du bas, header 1 ligne,
 * filtres et actions en feuilles du bas. Même seuil que le token
 * `--breakpoint-desk` de globals.css (desk = ≥ 861 px).
 */
const QUERY = "(max-width: 860px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function getSnapshot() {
  return window.matchMedia(QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

export function useCompactLayout(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
