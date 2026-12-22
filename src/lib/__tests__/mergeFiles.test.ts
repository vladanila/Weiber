import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { movePages, pageCount } from "../imageLayout";
import { assemblePdfDocument, inspectFilesForWorkbench, type PageTile } from "../pdfTools";

async function pdf(...widths: number[]) {
  const doc = await PDFDocument.create();
  widths.forEach(width => doc.addPage([width, 600]));
  return new File([new Uint8Array(await doc.save())], "same.pdf", { type: "application/pdf" });
}

async function fixture() {
  const files = [await pdf(101, 102), await pdf(201), await pdf(301, 302, 303)];
  const { docs, pages } = await inspectFilesForWorkbench(files, "files");
  const sources = new Map(docs.map(doc => [doc.id, doc]));
  const exportPages = async (order: PageTile[]) => {
    const bytes = await assemblePdfDocument(sources, order, {});
    const result = await PDFDocument.load(bytes);
    expect(result.getPageCount()).toBe(pageCount(order));
    return result.getPages();
  };
  return { files, pages, exportPages };
}

describe("Merge PDF file cards", () => {
  it("uses one cover per input, including repeated filenames", async () => {
    const { pages } = await fixture();
    expect(pages.map(t => t.wholePdfPages)).toEqual([2, 1, 3]);
    expect(pages.every(t => t.sourcePageIndex === 0)).toBe(true);
    expect(new Set(pages.map(t => t.uid)).size).toBe(3);
    expect(pageCount(pages)).toBe(6);
  });

  it("moves files both ways without changing the pages inside them", async () => {
    const { pages, exportPages } = await fixture();
    const ids = new Set([pages[0].uid]);
    const right = movePages(pages, ids, 3);
    expect((await exportPages(right)).map(p => p.getWidth())).toEqual([201, 301, 302, 303, 101, 102]);
    const left = movePages(right, ids, 0);
    expect((await exportPages(left)).map(p => p.getWidth())).toEqual([101, 102, 201, 301, 302, 303]);
  });

  it("applies rotation, duplication and removal to complete files", async () => {
    const { pages, exportPages } = await fixture();
    const output = await exportPages([{ ...pages[0], rotationDelta: 90 }, pages[0]]);
    expect(output.map(p => p.getWidth())).toEqual([101, 102, 101, 102]);
    expect(output.map(p => p.getRotation().angle)).toEqual([90, 90, 0, 0]);
  });

  it("keeps individual pages for other PDF tools", async () => {
    const { files } = await fixture();
    const { pages } = await inspectFilesForWorkbench(files);
    expect(pages.map(t => t.sourcePageIndex)).toEqual([0, 1, 0, 0, 1, 2]);
    expect(pages.every(t => !t.wholePdfPages)).toBe(true);
  });

  it("rejects dropped images in the PDFs-only view", async () => {
    await expect(inspectFilesForWorkbench([new File([], "picture.png")], "files")).rejects.toThrow("Choose PDF");
  });
});
