import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { CategoryPrint } from "@/components/CategoryPrint";
import { CATEGORIES } from "@/data/catalog";
import { offlineSelection } from "@/lib/offline";
import { DEFAULT_PREFS, readPrefs, writePrefs } from "@/lib/storage";

afterEach(() => vi.unstubAllGlobals());

it("assigns each category a different decorative print without embedded captions", () => {
  const cells = CATEGORIES.map(({ id }) => {
    const html = renderToStaticMarkup(createElement(CategoryPrint, { id }));
    expect(html).toContain('aria-hidden="true"');
    expect(html.replace(/<[^>]*>/g, "")).toBe("");
    const sheet = html.match(/prints\/(\w+)\.webp/)?.[1];
    const position = html.match(/background-position:([\d.]+)% ([\d.]+)%/);
    expect(["objects", "collection"]).toContain(sheet);
    expect(sheet === "objects" ? ["0", "100"] : ["0", "50", "100"]).toContain(position?.[1]);
    expect(["0", "100"]).toContain(position?.[2]);
    return [sheet, position?.[1], position?.[2]].join("-");
  });
  expect(new Set(cells).size).toBe(CATEGORIES.length);
});

it("includes all print sheets even with just one offline pin", () => {
  const assets = ["collection", "objects", "triptych", "privacy", "shortcuts"]
    .map((name) => ({ path: "./prints/" + name + ".webp", size: 1 }));
  expect(offlineSelection(assets, ["word-counter"])).toEqual(assets);
});

it("reads only a boolean motion preference and preserves existing settings", () => {
  let raw = "";
  const localStorage = {
    getItem: () => raw,
    setItem: (_key: string, value: string) => { raw = value; },
  };
  vi.stubGlobal("window", Object.assign(new EventTarget(), { localStorage }));
  raw = JSON.stringify({ ...DEFAULT_PREFS, theme: "dark", homeShelf: "recent" });
  expect(readPrefs().reduceMotion).toBe(false);
  raw = JSON.stringify({ ...readPrefs(), reduceMotion: "false" });
  expect(readPrefs().reduceMotion).toBe(false);
  expect(writePrefs({ ...readPrefs(), reduceMotion: true })).toBe(true);
  raw += " "; // Force a fresh read as on a storage event.
  expect(readPrefs()).toMatchObject({ theme: "dark", homeShelf: "recent", reduceMotion: true });
  writePrefs(DEFAULT_PREFS);
  expect(readPrefs().reduceMotion).toBeFalsy();
});
