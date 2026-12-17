import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accentPalette } from "@/lib/personalisation";
import { resolveTheme } from "@/lib/storage";

const css = readFileSync("src/app/globals.css", "utf8");
const dark = css.split('html[data-theme="dark"] {')[1].split("}")[0];
const colors = new Map(Array.from(dark.matchAll(/--([\w-]+): (#[\da-f]{6});/gi), ([, k, v]) => [k, v]));

function rgb(name: string) {
  const hex = colors.get(name);
  if (!hex) throw new Error("Missing colour " + name);
  return hex.slice(1).match(/../g)!.map(v => parseInt(v, 16));
}

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map(value => {
    const c = value / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}

function contrast(a: number[], b: number[]) {
  const lighter = Math.max(luminance(a), luminance(b));
  const darker = Math.min(luminance(a), luminance(b));
  return (lighter + .05) / (darker + .05);
}

describe("dark palette", () => {
  const layers = ["bg-canvas", "bg-field", "bg-surface", "bg-toolbar", "bg-elevated", "bg-muted"];

  it("distinguishes the workspace layers", () => {
    const light = layers.map(layer => luminance(rgb(layer)));
    expect(light).toEqual([...light].sort((a, b) => a - b));
    expect(new Set(light).size).toBe(layers.length);
  });

  it.each(["text-primary", "text-secondary", "text-muted", "default-blue", "rose", "indigo", "sky", "emerald", "amber"])(
    "%s is legible across the workspace", name => {
      for (const bg of layers) expect(contrast(rgb(name), rgb(bg))).toBeGreaterThanOrEqual(4.5);
    }
  );

  it("keeps field outlines distinct", () => {
    for (const bg of layers) expect(contrast(rgb("border-field"), rgb(bg))).toBeGreaterThanOrEqual(3);
  });

  it("keeps labels readable on filled buttons", () => {
    for (const bg of ["default-blue", "accent-hover"]) {
      expect(contrast(rgb("accent-contrast"), rgb(bg))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(rgb("rose-contrast"), rgb("rose"))).toBeGreaterThanOrEqual(4.5);
  });

  it("adapts custom accent colours for selected controls and text", () => {
    const steps = ["00", "40", "80", "c0", "ff"];
    for (const r of steps) for (const g of steps) for (const b of steps) {
      const accent = accentPalette("#" + r + g + b, true)!.match(/\d+/g)!.map(Number);
      const selected = rgb("bg-elevated").map((v, i) => v * .86 + accent[i] * .14);
      for (const bg of [selected, rgb("bg-muted"), rgb("accent-contrast")]) {
        expect(contrast(accent, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("theme resolution", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps explicit choices independent of the OS", () => {
    const matchMedia = vi.fn();
    vi.stubGlobal("window", { matchMedia });
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
    expect(matchMedia).not.toHaveBeenCalled();
  });

  it("uses the same dark scheme query as the initial page", () => {
    const matchMedia = vi.fn().mockReturnValueOnce({ matches: true }).mockReturnValue({ matches: false });
    vi.stubGlobal("window", { matchMedia });
    expect(resolveTheme("system")).toBe("dark");
    expect(resolveTheme("system")).toBe("light");
    expect(matchMedia).toHaveBeenCalledWith("(prefers-color-scheme: dark)");
  });

  it("defaults to light when system settings are unavailable", () => {
    vi.stubGlobal("window", {});
    expect(resolveTheme("system")).toBe("light");
  });
});
