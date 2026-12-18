import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { frequentTools, searchCommands, searchTools } from "../toolSearch";
import { wordLines } from "../pdfLines";
import { wordDocument } from "../pdfWord";
import { resolvePageSelection } from "../pdfRasterTools";

describe("Command palette", () => {
  it.each([
    ["make my image smaller", "image-compress"],
    ["remove a PDF page", "pdf-extract-delete"],
    ["PDF to Word", "pdf-to-text"],
    ["pdf to docx", "pdf-to-text"],
    ["compresss image", "image-compress"],
  ])("understands %s", (query, slug) => expect(searchTools(query)[0]?.slug).toBe(slug));

  it("separates commands and tolerates transposition", () => {
    expect(searchCommands(">")).toHaveLength(7);
    expect(searchCommands("OMR")[0].href).toBe("/downloads/");
    expect(searchCommands(">open settigns")[0].href).toBe("/settings/");
    expect(searchCommands("dark mode")[0].slug).toBe(">theme");
    expect(searchCommands("compress image")).toHaveLength(0);
  });
  it("respects history settings without mutating recency", () => {
    const prefs = { favorites: [], rememberRecents: true, recentTools: ["image-compress", "word-counter", "pdf-to-text"]
      .map((slug, i) => ({ slug, visits: i + 1, visitedAt: 3 - i })) };
    expect(frequentTools(prefs).map(t => t.slug)).toEqual(["pdf-to-text", "word-counter"]);
    expect(prefs.recentTools[0].slug).toBe("image-compress");
    expect(frequentTools({ ...prefs, rememberRecents: false })).toEqual([]);
  });
});

describe("Word export", () => {
  const page = { pageNumber: 1, text: "A & B <test> 📚", wordCount: 5, charCount: 15 };
  const xml = async (blob: Blob) => strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))["word/document.xml"]);
  it("preserves editable Unicode and page order", async () => {
    const pages = resolvePageSelection("2,1", 2).pages.map(pageNumber => ({ ...page, pageNumber }));
    const doc = await xml(await wordDocument(pages, true, []));
    expect(doc).toContain("A &amp; B &lt;test&gt; 📚");
    expect(doc.indexOf("Page 2")).toBeLessThan(doc.indexOf("Page 1"));
    expect(doc.match(/<w:sectPr>/g)).toHaveLength(2);
  });
  it("recognises headings and adjacent column rows", async () => {
    const run = (str: string, x: number, y: number, height = 11) =>
      ({ str, width: 25, transform: [1, 0, 0, 1, x, y], height });
    const lines = wordLines([run("Title", 0, 120, 24), run("One", 0, 100), run("Two", 100, 100),
      run("Three", 0, 80), run("Four", 100, 80)]);
    const doc = await xml(await wordDocument([{ ...page, lines }], false, []));
    expect(doc).toContain("Heading2");
    expect(doc).toContain("<w:tbl>");
    expect(doc).not.toContain("Page 1");
    expect(doc.match(/<w:tc>/g)).toHaveLength(4);
  });
  it("declines an empty range", async () => {
    await expect(wordDocument([], false, [])).rejects.toThrow("Select");
  });
});
