import registry from "../../../docs/design-system/components.json";
import { Mono } from "./ui";

/** En-tête d'une page composant : lien Figma (registre) et capture Figma (Light). */
export function ComponentDoc({ name }: { name: string }) {
  const link = (registry as Record<string, string>)[name];
  const capture = `/figma/${name.toLowerCase()}.png`;

  return (
    <section className="space-y-3">
      {link ? (
        <a href={link} target="_blank" rel="noreferrer" className="text-sm text-primary underline underline-offset-4">
          Ouvrir {name} dans Figma
        </a>
      ) : (
        <p className="text-sm text-muted-foreground">Aucun lien Figma dans le registre (docs/design-system/components.json).</p>
      )}
      <div className="space-y-1">
        <img src={capture} alt={`Capture Figma de ${name}`} className="max-w-full rounded-lg border border-border" />
        <p className="text-xs text-muted-foreground">Capture Figma, mode Light. Si l'image est absente : <Mono>/sync-component {name}</Mono>.</p>
      </div>
    </section>
  );
}
