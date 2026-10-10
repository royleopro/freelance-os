// Espacements réellement utilisés dans le projet, extraits des classes source.
const sources = import.meta.glob<string>(["../../**/*.{ts,tsx}", "!../../docs/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const SPACING_CLASS = /(?<![\w-])(?:[a-z]+:)*(?:-?)(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y|inset)-(\d+(?:\.\d+)?)(?![\w.-])/g;

export function usedSpacingSteps(): number[] {
  const steps = new Set<number>();
  for (const src of Object.values(sources)) {
    for (const m of src.matchAll(SPACING_CLASS)) steps.add(Number(m[1]));
  }
  return [...steps].sort((a, b) => a - b);
}
