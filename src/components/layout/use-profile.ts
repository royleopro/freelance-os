"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toUpperCase();
}

/** Nom affiché du compte connecté (pas d'e-mail affiché). */
export function useProfile() {
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    let active = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!active) return;
        const user = data.user;
        const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
        const fromMeta = meta.full_name ?? meta.name;
        const candidate =
          typeof fromMeta === "string" && fromMeta.trim()
            ? fromMeta
            : user?.email?.split("@")[0] ?? "";
        setName(candidate);
      });
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return { name, initials: initialsOf(name), signOut };
}
