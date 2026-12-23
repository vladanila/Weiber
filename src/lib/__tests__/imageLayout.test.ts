import { describe, it, expect } from "vitest";
import { PDFDocument, PageSizes } from "pdf-lib";
import { readFileSync } from "node:fs";
import { assemblePdfDocument, inspectFilesForWorkbench } from "../pdfTools";
import { defaultLayout, movePages, pageCount, type ImageLayout } from "../imageLayout";

async function pictures(count: number) {
  const data = readFileSync("public/downloads/ruled.png");
  const file = new File([new Uint8Array(data)], "paper.png", { type: "image/png" });
  const { docs, pages } = await inspectFilesForWorkbench([file]);
  const tiles = Array.from({ length: count }, (_, i) => ({ ...pages[0], uid: String(i), rotationDelta: i % 4 * 90 }));
  const build = async (layout: ImageLayout) => PDFDocument.load(await assemblePdfDocument(
    new Map([[docs[0].id, docs[0]]]), tiles, { layout }
  ));
  return { tiles, build, data };
}

describe("Image layout and page ordering", () => {
  it("places a non-contiguous selection at either end in document order", async () => {
    const { tiles } = await pictures(5);
    const ids = new Set(["3", "1"]);
    expect(movePages(tiles, ids, 0).map(t => t.uid)).toEqual(["1", "3", "0", "2", "4"]);
    expect(movePages(tiles, ids, 5).map(t => t.uid)).toEqual(["0", "2", "4", "1", "3"]);
    expect(movePages(tiles, new Set(["1"]), 2)).toBe(tiles);
    expect(tiles.map(t => t.uid)).toEqual(["0", "1", "2", "3", "4"]);
  });

  it("exports same-named files in card order after right and left moves", async () => {
    const files = ["india-physical", "ruled", "dot-grid"].map(name =>
      new File([new Uint8Array(readFileSync("public/downloads/" + name + ".png"))], "scan.png", { type: "image/png" })
    );
    const { docs, pages } = await inspectFilesForWorkbench(files);
    const sources = new Map(docs.map(doc => [doc.id, doc]));
    const sizes = docs.map(({ bytes }) => {
      const header = new DataView(bytes.buffer, bytes.byteOffset);
      return [header.getUint32(16) * .75, header.getUint32(20) * .75];
    });
    const order = async (tiles: typeof pages) => {
      const layout: ImageLayout = { ...defaultLayout, paper: "Original", margin: 0 };
      const doc = await PDFDocument.load(await assemblePdfDocument(sources, tiles, { layout }));
      return doc.getPages().map(p => [p.getWidth(), p.getHeight()]);
    };
    const first = new Set([pages[0].uid]);
    const right = movePages(pages, first, 3);
    expect(await order(right)).toEqual([sizes[1], sizes[2], sizes[0]]);
    expect(await order(movePages(right, first, 0))).toEqual(sizes);
  });

  it("retains rotations and selected-image order when moving a group", async () => {
    const { tiles } = await pictures(5);
    const selected = new Set(["0", "2", "3"]);
    const moved = movePages(tiles, selected, 5);
    expect(moved.map(t => t.uid)).toEqual(["1", "4", "0", "2", "3"]);
    expect(moved.filter(t => selected.has(t.uid)).map(t => t.rotationDelta)).toEqual([0, 180, 270]);
    expect(pageCount(moved, { ...defaultLayout, perPage: 4 })).toBe(2);
  });

  for (const perPage of [1, 2, 4, 6, 9] as const) {
    it("keeps a partial last sheet with " + perPage + " images per page", async () => {
      const { tiles, build } = await pictures(perPage + 1);
      const layout = { ...defaultLayout, perPage, margin: 40 };
      const doc = await build(layout);
      expect(pageCount(tiles, layout)).toBe(2);
      expect(doc.getPageCount()).toBe(2);
      expect(doc.getPage(0).getWidth()).toBeCloseTo(PageSizes.A4[0]);
    });
  }

  for (const paper of ["A4", "Letter", "Legal"] as const) {
    it("uses landscape " + paper + " dimensions", async () => {
      const { build } = await pictures(2);
      const doc = await build({ ...defaultLayout, paper, landscape: true, mode: "Fill", perPage: 2 });
      expect(doc.getPage(0).getWidth()).toBeCloseTo(PageSizes[paper][1]);
      expect(doc.getPage(0).getHeight()).toBeCloseTo(PageSizes[paper][0]);
    });
  }

  it("uses native dimensions, rotation and physical margins on original paper", async () => {
    const { build, data } = await pictures(2);
    const doc = await build({ ...defaultLayout, paper: "Original", perPage: 4, margin: 25.4 });
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getWidth()).toBeCloseTo(data.readUInt32BE(16) * .75 + 144);
    expect(doc.getPage(1).getWidth()).toBeCloseTo(data.readUInt32BE(20) * .75 + 144);
  });
});
