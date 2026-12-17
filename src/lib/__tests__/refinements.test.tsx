import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { snapPercent } from "@/components/Guides";
import { ToolIllustration } from "@/components/ToolPreviewArt";
import { FileSample } from "@/components/FileSample";
import { TOOLS } from "@/data/catalog";
import { palettes, paletteFor } from "../palettes";
import { readPrefs } from "../storage";

describe("preview guides", () => {
  it("clamps to the canvas and snaps only close to a guide", () => {
    expect([-1, 1, 17, 33, 49, 52, 67, 99, 105].map(snapPercent))
      .toEqual([0, 0, 17, 100 / 3, 50, 52, 200 / 3, 100, 100]);
  });
});

describe("directory and home previews", () => {
  it("renders nonempty, decorative artwork for each tool", () => {
    for (const tool of TOOLS) {
      const html = renderToStaticMarkup(<ToolIllustration tool={tool} />);
      expect(html, tool.slug).toContain('aria-hidden="true"');
      expect(html, tool.slug).toContain('data-kind="' + tool.categoryId + '"><');
      expect(html, tool.slug).not.toMatch(/^<div[^>]*><\/div>$/);
    }
  });

  it("only requests bounded local media previews", () => {
    const sample = (type: string, size: number) => FileSample({ file: { type, size } as File });
    const mib = 1024 * 1024;
    expect(sample("image/png", 25 * mib)).toBeTruthy();
    expect(sample("image/jpeg", 25 * mib + 1)).toBeNull();
    expect(sample("image/svg+xml", 5)).toBeNull();
    expect(sample("audio/wav", 8 * mib)).toBeTruthy();
    expect(sample("audio/mpeg", 8 * mib + 1)).toBeNull();
    expect(sample("application/pdf", 1)).toBeNull();
  });
});

describe("appearance settings", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("recognises six unique presets with valid colours", () => {
    expect(new Set(palettes.map(p => p.name)).size).toBe(6);
    for (const p of palettes) {
      expect(paletteFor(p.name)).toBe(p);
      for (const colour of [p.surface, p.canvas, p.accent]) expect(colour).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(paletteFor("__proto__")).toBeUndefined();
  });

  it("migrates existing preferences without opting into rotation or switching layouts", () => {
    let prefs: object = { theme: "dark", favorites: ["pdf-viewer"] };
    vi.stubGlobal("window", { localStorage: { getItem: () => JSON.stringify(prefs) } });
    expect(readPrefs()).toMatchObject({ ...prefs, listView: false, rotateArt: false });
    prefs = { palette: "Sage", rotateArt: true, listView: true, compact: false };
    expect(readPrefs()).toMatchObject(prefs);
    prefs = { palette: "other", rotateArt: "true", listView: 1 };
    expect(readPrefs()).toMatchObject({ palette: undefined, rotateArt: false, listView: false });
  });
});
