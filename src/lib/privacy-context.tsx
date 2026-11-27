"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

interface PrivacyContextValue {
  isHidden: boolean;
  toggle: () => void;
}

const STORAGE_KEY = "privacy-mode";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function readHidden(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

const PrivacyContext = createContext<PrivacyContextValue>({
  isHidden: false,
  toggle: () => {},
});

/** Masquage des montants (œil du header), état mémorisé dans le navigateur. */
export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const isHidden = useSyncExternalStore(subscribe, readHidden, () => false);

  const toggle = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(!readHidden()));
    } catch {
      // stockage indisponible : l'état reste en mémoire pour la session
    }
    emit();
  }, []);

  return (
    <PrivacyContext.Provider value={{ isHidden, toggle }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacyMode() {
  return useContext(PrivacyContext);
}
