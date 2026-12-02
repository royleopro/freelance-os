"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProfile } from "./use-profile";

/** Bloc profil : avatar aux initiales, nom, déconnexion. */
export function ProfileBlock() {
  const { name, initials, signOut } = useProfile();

  return (
    <div className="flex items-center gap-3 rounded-xl p-2">
      <div
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        {initials || "·"}
      </div>
      <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
        {name || "Mon compte"}
      </p>
      <Button
        variant="ghost"
        size="icon"
        onClick={signOut}
        aria-label="Se déconnecter"
        title="Se déconnecter"
      >
        <LogOut />
      </Button>
    </div>
  );
}
