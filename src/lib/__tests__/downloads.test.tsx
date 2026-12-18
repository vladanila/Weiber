import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PDFDocument, PageSizes } from "pdf-lib";
import papers from "@/data/downloads.json";
import DownloadsPage from "@/app/downloads/page";
import { searchCommands } from "../toolSearch";

describe("Printable downloads", () => {
  it("keeps all downloads distinct and labels each one A4", () => {
    expect(new Set(papers.map(item => item.file)).size).toBe(papers.length);
    const html = renderToStaticMarkup(<DownloadsPage />);
    expect(html.match(/<li>A4(?: landscape)?<\/li>/g)).toHaveLength(papers.length);
    expect(html.match(/<li>A4 landscape<\/li>/g)).toHaveLength(3);
    expect(html.match(/ download="/g)).toHaveLength(papers.length);
    for (const { file, title } of papers) {
      expect(html).toContain('download="' + file + '"');
      expect(html).toContain('aria-label="Download PDF · ' + title + '"');
    }
  });

  for (const { file, title, pages, bytes, landscape } of papers) {
    it("checks the A4 page boxes and previews for " + file, async () => {
      const data = readFileSync("public/downloads/" + file);
      expect(data.length).toBe(bytes);
      // The original print-enabled OMR has editing restrictions. Read page dimensions only.
      const doc = await PDFDocument.load(data, { ignoreEncryption: file === "OMR.pdf", updateMetadata: false });
      expect(doc.getPageCount()).toBe(pages.length);
      for (const [i, page] of doc.getPages().entries()) {
        for (const box of [page.getMediaBox(), page.getCropBox()]) {
          expect(Math.abs(box.width - PageSizes.A4[landscape ? 1 : 0])).toBeLessThan(.5);
          expect(Math.abs(box.height - PageSizes.A4[landscape ? 0 : 1])).toBeLessThan(.5);
        }
        expect(page.getRotation().angle).toBe(0);
        const preview = readFileSync("public/downloads/" + pages[i].image);
        expect(preview.toString("ascii", 1, 4)).toBe("PNG");
        expect(preview.readUInt32BE(16) / preview.readUInt32BE(20)).toBeCloseTo(landscape ? 297 / 210 : 210 / 297, 2);
      }
      expect(searchCommands(title).some(c => c.href === "/downloads/")).toBe(true);
    });
  }
});
