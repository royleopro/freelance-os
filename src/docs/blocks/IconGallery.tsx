import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { usedIconNames, getIcon } from "../tokens/icons";
import { Mono, Panel } from "./ui";

const NAMES = usedIconNames();

/** Icônes lucide réellement importées dans src/ (hors doc). */
export function IconGallery() {
  const [query, setQuery] = useState("");
  const names = useMemo(
    () => NAMES.filter((n) => n.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Input
          aria-label="Rechercher une icône"
          placeholder="Rechercher une icône…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-xs"
        />
        <p className="text-xs text-muted-foreground tabular-nums">
          {names.length} / {NAMES.length} icônes
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {names.map((name) => {
          const Icon = getIcon(name);
          return (
            <Panel key={name} className="flex flex-col items-center gap-2 p-3 text-center">
              {Icon && <Icon className="h-5 w-5" />}
              <Mono>{name}</Mono>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
