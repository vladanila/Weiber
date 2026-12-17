import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CATEGORIES } from "@/data/catalog";
import { DimensionField, Level, Metric } from "@/components/StudioFields";
import { emptyArtwork } from "@/lib/emptyArtwork";

describe("Studio presentation", () => {
  it("provides a distinct local illustration for every category", () => {
    const art = CATEGORIES.map(category => emptyArtwork(category.id));
    expect(new Set(art).size).toBe(CATEGORIES.length);
    for (const mask of art) expect(mask).toMatch(/^url\("data:image\/svg\+xml,/);
  });

  it.each([[1, "Decrease"], [6144, "Increase"]] as const)("prevents steps beyond %i px", (value, direction) => {
    const html = renderToStaticMarkup(<DimensionField id="width" label="width" value={value}
      update={() => {}} min={1} max={6144} />);
    expect(html).toContain('type="number"');
    expect(html).toContain('aria-label="' + direction + ' width" disabled=""');
    expect(html.match(/disabled=""/g)).toHaveLength(1);
    expect(html).toContain('value="' + value + '"');
  });

  it.each([[20, 0], [60, 50], [100, 100], [125, 100]])("fills a nonzero range at %i", (value, percent) => {
    const html = renderToStaticMarkup(<Level aria-label="Quality" value={value} min={20} max={100} readOnly />);
    expect(html).toContain('aria-label="Quality"');
    expect(html).toContain('type="range"');
    expect(html).toContain("--filled:" + percent + "%");
  });

  it("keeps the current value available without animation", () => {
    expect(renderToStaticMarkup(<Metric value={42} />)).toContain(">42<");
  });
});
