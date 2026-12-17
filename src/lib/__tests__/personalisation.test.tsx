import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CategoryPrint } from "@/components/CategoryPrint";
import { getToolBySlug } from "@/data/catalog";
import { accentPalette, movePin, parseAccent } from "@/lib/personalisation";
import { DEFAULT_PREFS, readPrefs, writePrefs } from "@/lib/storage";
import { homeShelf } from "@/lib/toolSearch";

afterEach(() => vi.unstubAllGlobals());

describe("personalisation", () => {
  it.each([null, "blue", "#ABC", 123, "#fff0000", "#ff0000;", "red;display:none"])(
    "rejects malformed colour %j", (value) => {
      expect(parseAccent(value)).toBeUndefined();
      expect(accentPalette(value, false)).toBeNull();
    }
  );

  it("retains a legible accent against light and dark surfaces", () => {
    function luminance(rgb: number[]) {
      return rgb.reduce((sum, value, index) => {
        const c = value / 255;
        return sum + [.2126, .7152, .0722][index] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      }, 0);
    }
    for (const color of ["#000000", "#ffffff", "#ff9900", "#FF00CC", "#349001", "#ffff00", "#888888", "#003080"]) {
      const light = luminance(accentPalette(color, false)!.match(/\d+/g)!.map(Number));
      const dark = luminance(accentPalette(color, true)!.match(/\d+/g)!.map(Number));
      expect((luminance([245, 245, 247]) + .05) / (light + .05)).toBeGreaterThan(4.5);
      expect((dark + .05) / (luminance([38, 38, 40]) + .05)).toBeGreaterThan(4.5);
    }
  });

  it("upgrades old preferences without losing saved pins or opting into new layouts", () => {
    let raw = JSON.stringify({ ...DEFAULT_PREFS, compact: 1, minimalHome: "true", accent: false });
    const localStorage = { getItem: () => raw, setItem: (_: string, v: string) => { raw = v; } };
    vi.stubGlobal("window", Object.assign(new EventTarget(), { localStorage }));
    expect(readPrefs()).toMatchObject({ compact: false, minimalHome: false, favorites: DEFAULT_PREFS.favorites });
    expect(readPrefs().accent).toBeUndefined();
    expect(writePrefs({ ...readPrefs(), accent: "#6B3045", compact: true, minimalHome: true })).toBe(true);
    raw += " ";
    expect(readPrefs()).toMatchObject({ accent: "#6b3045", compact: true, minimalHome: true });
    writePrefs(DEFAULT_PREFS);
    expect(readPrefs().accent).toBeUndefined();
  });
});

describe("pin order", () => {
  const pins = ["image-resize", "photo-editor", "pdf-studio", "image-compress"];
  it("moves in both directions without mutating the old list", () => {
    const order = movePin(pins, "image-resize", "pdf-studio");
    expect(order).toEqual(["photo-editor", "pdf-studio", "image-resize", "image-compress"]);
    expect(movePin(order, "image-resize", "photo-editor")).toEqual(pins);
    expect(pins[0]).toBe("image-resize");
  });
  it("ignores missing targets, removed pins and drops in place", () => {
    expect(movePin(pins, "photo-editor", "missing")).toBe(pins);
    expect(movePin(pins, "missing", "photo-editor")).toBe(pins);
    expect(movePin(pins, "photo-editor", "photo-editor")).toBe(pins);
  });
  it("respects a new order without disturbing recently opened tools", () => {
    const favorites = movePin(pins, "pdf-studio", "image-resize");
    const prefs = { ...DEFAULT_PREFS, favorites, recentTools: [{ slug: "word-counter", visitedAt: 1 }] };
    expect(homeShelf(prefs, "pinned").map(t => t.slug)).toEqual(favorites);
    expect(homeShelf(prefs, "personal")[0].slug).toBe("word-counter");
  });
});

it("gives six frequent tools distinct square illustrations without text", () => {
  const positions = ["image-convert", "image-crop", "image-resize", "photo-editor", "zip-studio", "pdf-compress"]
    .map((slug) => {
      const html = renderToStaticMarkup(<CategoryPrint id={getToolBySlug(slug)!.categoryId} slug={slug} />);
      expect(html).toContain("shortcuts.webp");
      expect(html).toContain("background-size:300% 200%");
      expect(html.replace(/<[^>]+>/g, "")).toBe("");
      return html.match(/background-position:([\d.]+% [\d.]+%)/)?.[1];
    });
  expect(new Set(positions).size).toBe(6);
});
