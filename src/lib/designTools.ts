export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function parseHexColor(input: string): RgbColor | null {
  const cleaned = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned[0] + cleaned[0], 16),
      g: parseInt(cleaned[1] + cleaned[1], 16),
      b: parseInt(cleaned[2] + cleaned[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    };
  }
  return null;
}

export function formatHex({ r, g, b }: RgbColor): string {
  return `#${[r, g, b]
    .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  return {
    r: Math.round(hue2rgb(hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(hn) * 255),
    b: Math.round(hue2rgb(hn - 1 / 3) * 255),
  };
}

function srgbChannelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(rgb: RgbColor): number {
  return (
    0.2126 * srgbChannelToLinear(rgb.r) +
    0.7152 * srgbChannelToLinear(rgb.g) +
    0.0722 * srgbChannelToLinear(rgb.b)
  );
}

export function contrastRatio(fg: RgbColor, bg: RgbColor): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function rgbToOklchString(rgb: RgbColor): string {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.hypot(a, bk);
  let H = (Math.atan2(bk, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${C < 0.002 ? "0" : H.toFixed(1)})`;
}

export function buildShadeScale(rgb: RgbColor): Array<{ step: number; hex: string }> {
  const hsl = rgbToHsl(rgb);
  const steps = [
    { step: 100, l: 94 },
    { step: 200, l: 84 },
    { step: 300, l: 72 },
    { step: 400, l: 58 },
    { step: 500, l: hsl.l },
    { step: 600, l: Math.max(12, Math.round(hsl.l * 0.78)) },
    { step: 700, l: Math.max(10, Math.round(hsl.l * 0.58)) },
    { step: 800, l: Math.max(7, Math.round(hsl.l * 0.4)) },
    { step: 900, l: Math.max(5, Math.round(hsl.l * 0.24)) },
  ];
  return steps.map((s) => ({
    step: s.step,
    hex: s.step === 500 ? formatHex(rgb) : formatHex(hslToRgb(hsl.h, hsl.s, s.l)),
  }));
}

export interface SvgOptimizeOptions {
  stripComments: boolean;
  collapseWhitespace: boolean;
  trimDecimals: boolean;
  useCurrentColor: boolean;
}

export function optimizeSvgMarkup(
  raw: string,
  options: SvgOptimizeOptions
): { optimized: string; width: string; height: string; viewBox: string } {
  let out = raw.replace(/<script[\s\S]*?<\/script>/gi, "");

  if (options.stripComments) {
    out = out
      .replace(/<\?xml[\s\S]*?\?>/gi, "")
      .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<metadata[\s\S]*?<\/metadata>/gi, "")
      .replace(/\s+(xmlns:(?:inkscape|sodipodi|sketch)|inkscape:[a-z-]+|sodipodi:[a-z-]+)="[^"]*"/gi, "");
  }

  if (options.trimDecimals) {
    out = out.replace(/(\d+\.\d{3,})/g, (match) => Number(match).toFixed(2));
  }

  if (options.useCurrentColor) {
    out = out.replace(/\bfill="(?!none|currentColor)[^"]+"/gi, 'fill="currentColor"');
  }

  if (options.collapseWhitespace) {
    out = out
      .replace(/>\s+</g, "><")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  const svgTag = out.match(/<svg\b[^>]*>/i)?.[0] ?? "";
  const width = svgTag.match(/\bwidth=["']([^"']+)["']/i)?.[1] ?? "auto";
  const height = svgTag.match(/\bheight=["']([^"']+)["']/i)?.[1] ?? "auto";
  const viewBox = svgTag.match(/\bviewBox=["']([^"']+)["']/i)?.[1] ?? "none";

  return { optimized: out, width, height, viewBox };
}
