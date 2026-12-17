import { describe, expect, it } from "vitest";
import { dragWidth, keyWidth, panelBounds, panelWidth, parseLayouts, sizeChange } from "@/lib/workspace";

describe("workspace sizing", () => {
  it("keeps a useful minimum width for wide settings", () => {
    expect(panelWidth(340, 10)).toBe(300);
    expect(panelWidth(260, 0)).toBe(260);
    expect(panelWidth(280, Number.NaN)).toBe(280);
    expect(panelWidth(320, 999)).toBe(460);
    expect(panelWidth(320)).toBe(320);
  });
  it("follows the pointer on opposite sides of the editor", () => {
    expect(dragWidth(300, 300, 38, true, 970)).toBe(338);
    expect(dragWidth(300, 300, 38, false, 970)).toBe(262);
    expect(dragWidth(300, 300, -2000, false, 970)).toBe(460);
  });
  it("moves the Markdown preview in percentages and handles an unavailable viewport", () => {
    expect(dragWidth(50, 50, 100, false, 1000)).toBe(40);
    expect(dragWidth(50, 50, -400, false, 800)).toBe(75);
    expect(dragWidth(50, 50, 60, false, 0)).toBe(50);
    expect(panelBounds(50)).toEqual({ min: 25, max: 75 });
  });
  it("maps the same arrow to the same physical direction", () => {
    expect(keyWidth(320, 320, "ArrowRight", false)).toBe(308);
    expect(keyWidth(320, 320, "ArrowRight", true)).toBe(332);
    expect(keyWidth(50, 50, "ArrowLeft", false)).toBe(52);
  });
  it("supports min, max and reset without intercepting unrelated keys", () => {
    expect(keyWidth(340, 350, "Home", false)).toBe(300);
    expect(keyWidth(340, 350, "End", false)).toBe(460);
    expect(keyWidth(340, 350, "Enter", false)).toBe(340);
    expect(keyWidth(340, 350, "Tab", false)).toBeUndefined();
  });
});

describe("layout preferences", () => {
  it("isolates tool choices and drops undeclared fields", () => {
    expect(parseLayouts({
      "photo-editor": { collapsed: true, width: 355, comparison: "pair", filename: "private.png" },
      "image-crop": { comparison: "output", source: "blob:preview" },
      "markdown-studio": { width: 35 },
    })).toEqual({
      "photo-editor": { collapsed: true, width: 355, comparison: "pair" },
      "image-crop": { comparison: "output" }, "markdown-studio": { width: 35 },
    });
  });
  it("ignores broken or out-of-range values", () => {
    expect(parseLayouts(null)).toEqual({});
    expect(parseLayouts([])).toEqual({});
    expect(parseLayouts({ "word-counter": { collapsed: "false", width: -5, comparison: "old" },
      "bad path": {}, anything: null })).toEqual({ "word-counter": {} });
  });
});

describe("encoded size feedback", () => {
  it.each([
    [1024, 512, "50% smaller · 512 B"],
    [100, 300, "200% larger · 200 B"],
    [100, 100, "Same size"],
    [0, 12, "12 B larger"],
    [10000, 9999, "<1% smaller · 1 B"],
    [10000, 10001, "<1% larger · 1 B"],
    [10000, 1, ">99% smaller · 9.8 KB"],
  ])("reports a change from %i to %i bytes", (original, output, message) => {
    expect(sizeChange(original, output)).toBe(message);
  });
});
