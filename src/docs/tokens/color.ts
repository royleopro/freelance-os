// Conversion CSS → RGBA via canvas (gère oklch, rgba, var résolues) et calcul WCAG.
type RGBA = [number, number, number, number];

let ctx: CanvasRenderingContext2D | null = null;
const SENTINEL = "#010203";

export function toRgba(value: string): RGBA | null {
  if (typeof document === "undefined" || !value) return null;
  ctx ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = SENTINEL;
  ctx.fillStyle = value;
  if (ctx.fillStyle === SENTINEL && value.trim().toLowerCase() !== SENTINEL) return null;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

export function luminance([r, g, b]: RGBA): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Compose `fg` (éventuellement translucide) sur un fond opaque. */
export function composite(fg: RGBA, bg: RGBA): RGBA {
  const a = fg[3];
  return [
    fg[0] * a + bg[0] * (1 - a),
    fg[1] * a + bg[1] * (1 - a),
    fg[2] * a + bg[2] * (1 - a),
    1,
  ];
}

export function contrastRatio(fg: RGBA, bg: RGBA): number {
  const L1 = luminance(fg);
  const L2 = luminance(bg);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

export type Grade = "AAA" | "AA" | "Échec";

/** Seuils WCAG 2.1 pour du texte normal. */
export function grade(ratio: number): Grade {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  return "Échec";
}

/** Une valeur ressemble-t-elle à une couleur CSS ? */
export function looksLikeColor(value: string): boolean {
  return /^(#|rgb|hsl|oklch|oklab|lab|lch|color\(|transparent|currentcolor)/i.test(value.trim());
}
