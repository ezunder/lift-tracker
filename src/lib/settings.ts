/** Set 1 yellow, 2 green, 3 blue, 4 purple, 5 and above red. */
export const DEFAULT_SET_COLORS = ['#f5d33f', '#3fbf5f', '#3d8ff0', '#a07cf0', '#ef5a5a'];
/** Offered when "how many colors" goes past the defaults. */
export const EXTRA_SET_COLORS = ['#f08a3c', '#3fd0c9', '#ee6fb8', '#c7c7c7', '#8fd14f', '#d6a36b'];
export const MAX_SET_COLORS = 10;

export const WEIGHT_STEPS = { lb: [0.5, 1, 2.5, 5], kg: [0.5, 1, 1.25, 2.5, 5] };
export const DEFAULT_WEIGHT_STEP = 0.5;

export function setColor(index: number, colors: string[]): string {
  return colors[Math.min(index, colors.length - 1)];
}

// ---------- Telling colors apart (OKLab, a color space where distance matches what eyes see) ----------

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export function oklab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363337363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Difference between two colors, roughly 0 (identical) to 100. */
export function colorDistance(a: string, b: string): number {
  const [l1, a1, b1] = oklab(a);
  const [l2, a2, b2] = oklab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100;
}

/** Dark text on light colors, white text on dark ones. */
export function textOn(hex: string): string {
  return oklab(hex)[0] > 0.62 ? '#111' : '#fff';
}

const TOO_CLOSE = 10;
const TOO_DARK = 0.42;
const TOO_PALE = 0.93;

/** Plain-language warnings about colors that would be hard to tell apart or to see. */
export function colorWarnings(colors: string[], theme: 'dark' | 'light' = 'dark'): string[] {
  const out: string[] = [];
  const label = (i: number) => (i === colors.length - 1 && colors.length > 1 ? `Set ${i + 1}+` : `Set ${i + 1}`);
  colors.forEach((c, i) => {
    const l = oklab(c)[0];
    if (theme === 'dark' && l < TOO_DARK) out.push(`${label(i)} is dark and may be hard to see on the black background.`);
    if (theme === 'light' && l > TOO_PALE) out.push(`${label(i)} is very pale and may be hard to see on the white background.`);
  });
  for (let i = 0; i < colors.length; i++)
    for (let j = i + 1; j < colors.length; j++)
      if (colorDistance(colors[i], colors[j]) < TOO_CLOSE) out.push(`${label(i)} and ${label(j)} look nearly the same.`);
  return out;
}
