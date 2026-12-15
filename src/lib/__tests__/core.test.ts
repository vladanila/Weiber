import { describe, expect, it } from "vitest";
import { CATEGORIES, TOOLS, getCategoryById, getToolBySlug } from "@/data/catalog";
import { computeTextDiff } from "@/lib/diffEngine";
import { buildSplitChunkSpecs } from "@/lib/pdfTools";

describe("Weiber catalog integrity", () => {
  it("contains 120 tools across 10 categories with unique slugs", () => {
    expect(CATEGORIES).toHaveLength(10);
    expect(TOOLS).toHaveLength(120);

    const slugs = new Set(TOOLS.map((t) => t.slug));
    expect(slugs.size).toBe(TOOLS.length);

    for (const tool of TOOLS) {
      expect(getCategoryById(tool.categoryId)).toBeDefined();
      expect(getToolBySlug(tool.slug)?.name).toBe(tool.name);
    }
  });
});

describe("diffEngine", () => {
  it("computes added, removed, and equal lines accurately", () => {
    const result = computeTextDiff("alpha\nbeta\ngamma", "alpha\nbeta-2\ngamma\ndelta", {
      ignoreWhitespace: false,
      ignoreCase: false,
      normalizeJson: false,
    });
    expect(result.lines.some((r) => r.kind === "equal" && r.text === "alpha")).toBe(true);
    expect(result.lines.some((r) => r.kind === "add" && r.text === "delta")).toBe(true);
    expect(result.stats.added).toBeGreaterThan(0);
  });
});

describe("pdfTools", () => {
  it("builds split chunk specs for every-N pages", () => {
    const chunks = buildSplitChunkSpecs(5, "every-n", 2, "");
    expect(chunks).toHaveLength(3);
    expect(chunks[0].pages).toEqual([1, 2]);
    expect(chunks[1].pages).toEqual([3, 4]);
    expect(chunks[2].pages).toEqual([5]);
  });
});
