import { expect, it, vi } from "vitest";
import { classifyFileInput, classifyTextInput, getToolBySlug, HANDOFF_TOOLS, TOOLS } from "@/data/catalog";
import { FILE_WORKFLOWS } from "@/data/workflows";
import { TOOL_REGISTRY } from "@/tools/registry";

vi.mock("next/dynamic", () => ({ default: () => () => null }));

it("routes every catalog slug to a registered component", () => {
  expect(Object.keys(TOOL_REGISTRY).sort()).toEqual(TOOLS.map((t) => t.slug).sort());
});

it("only recommends registered tools with unique destinations", () => {
  for (const list of Object.values(HANDOFF_TOOLS)) {
    expect(new Set(list).size).toBe(list.length);
    for (const slug of list) expect(TOOL_REGISTRY[slug]).toBeDefined();
  }
});

for (const [source, destinations] of Object.entries(FILE_WORKFLOWS)) {
  it(`checks every ${source} handoff against its output type`, () => {
    expect(TOOL_REGISTRY[source]).toBeDefined();
    const kind = source.startsWith("audio-") ? "audio"
      : source.startsWith("pdf-") && source !== "pdf-to-images" ? "pdf" : "image";
    expect(new Set(destinations).size).toBe(destinations.length);
    for (const slug of destinations) {
      expect(slug).not.toBe(source);
      expect(getToolBySlug(slug)?.accepts, slug).toContain(kind);
    }
  });
}

it("ranks text tools for prose and avoids unrelated filler for CSV", () => {
  expect(classifyTextInput("Just some text").matchedTools[0].slug).toBe("word-counter");
  const tools = classifyTextInput("city,id\nLima,3").matchedTools;
  expect(tools[0].slug).toBe("csv-studio");
  expect(tools.some((tool) => tool.slug === "mock-data")).toBe(false);
  expect(classifyFileInput(new File(["key: value"], "test.yml")).matchedTools[0].slug).toBe("yaml-json");
});
