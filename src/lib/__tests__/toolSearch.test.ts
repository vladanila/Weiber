import { expect, it } from "vitest";
import { CATEGORIES, TOOLS, getToolsByCategory } from "@/data/catalog";
import { DEFAULT_PREFS } from "@/lib/storage";
import { homeShelf, searchTools, shortcuts } from "@/lib/toolSearch";

const prefs = {
  ...DEFAULT_PREFS,
  favorites: ["unavailable", "image-crop", "image-crop", "csv-studio"],
  recentTools: ["csv-studio", "qr-studio", "missing"].map((slug) => ({slug, visitedAt: 1})),
};

it("finds every tool by exact name and slug without mutating the catalogue", () => {
  const initial = TOOLS.slice();
  for (const tool of TOOLS) {
    for (const q of [tool.name, tool.slug]) {
      expect(searchTools(q, TOOLS, prefs)[0]?.slug, q).toBe(tool.slug);
    }
  }
  expect(TOOLS).toEqual(initial);
});
it.each([
  ["How do I shrink my photos?", "image-compress"],
  ["PDF to .jpg", "pdf-to-images"],
  [".JPEG into PDF", "images-to-pdf"],
  ["CSV to JSON", "csv-studio"],
  ["JSON to CSV", "json-formatter"],
  ["remove bg", "remove-solid-bg"],
  ["merge pdfs", "merge-pdf"],
  ["pdf comptess", "pdf-compress"],
  ["imgae resize", "image-resize"],
  ["resize pictur", "image-resize"],
  ["compresss jpeg", "image-compress"],
  ["make my PDF smaller", "pdf-compress"],
  ["pretty print JSON", "json-formatter"],
  ["cut music", "audio-trimmer"],
  ["PNG to WEBP", "image-convert"],
  ["reorder pages", "pdf-organize"],
  ["scan QR code", "qr-scanner"],
  ["word count", "word-counter"],
])("ranks %s first for its intended tool", (q, slug) => {
  expect(searchTools(q)[0]?.slug).toEqual(slug);
});
it("keeps category and input restrictions, empty queries and empty results", () => {
  expect(searchTools("   ")).toEqual(TOOLS);
  expect(searchTools("no-such-tool-748923")).toEqual([]);
  expect(searchTools("🎻")).toEqual([]);
  expect(searchTools("pdf", getToolsByCategory("images"))).not.toContainEqual(expect.objectContaining({slug: "pdf-compress"}));
  for (const cat of CATEGORIES) {
    const group = getToolsByCategory(cat.id);
    expect(searchTools(cat.name, group)).toHaveLength(group.length);
  }
});
it("orders valid unique shortcuts and keeps a popular fallback", () => {
  expect(shortcuts(prefs).pinned.map((t) => t.slug)).toEqual(["image-crop", "csv-studio"]);
  expect(searchTools("", TOOLS, prefs).slice(0, 3).map((t) => t.slug)).toEqual(["image-crop", "csv-studio", "qr-studio"]);
  const tools = homeShelf(prefs, "personal");
  expect(new Set(tools).size).toBe(6);
  expect(tools.slice(0, 3).map((t) => t.slug)).toEqual(["csv-studio", "image-crop", "qr-studio"]);
  expect(homeShelf(prefs, "recent")).toHaveLength(2);
  expect(homeShelf(prefs, "pinned")).toHaveLength(2);
});
it("hides stale history if recents are switched off, even with malformed preferences", () => {
  const paused = {...prefs, rememberRecents: false, favorites: []};
  expect(homeShelf(paused, "personal")).toEqual(homeShelf(prefs, "popular"));
  expect(homeShelf(paused, "recent")).toEqual([]);
  expect(homeShelf(paused, "pinned")).toEqual([]);
  expect(searchTools("", TOOLS, paused)).toEqual(TOOLS);
});
