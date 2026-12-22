import {
  clip, degrees, endPath, PageSizes, popGraphicsState, pushGraphicsState, rectangle,
  type PDFDocument, type PDFImage, type PDFPage,
} from "pdf-lib";
import type { PageTile, SourceDocument } from "./pdfTools";

export type ImageLayout = {
  paper: "A4" | "Letter" | "Legal" | "Original";
  landscape: boolean;
  margin: number;
  mode: "Fit" | "Fill" | "Original";
  perPage: 1 | 2 | 4 | 6 | 9;
};

export const defaultLayout: ImageLayout = {
  paper: "A4", landscape: false, margin: 10, mode: "Fit", perPage: 1,
};

export function pageCount(tiles: PageTile[], layout?: ImageLayout) {
  if (!layout) return tiles.reduce((sum, tile) => sum + (tile.wholePdfPages ?? 1), 0);
  return Math.ceil(tiles.length / (layout.paper !== "Original" ? layout.perPage : 1));
}

// The insertion boundary is indexed in the original list, before lifting any cards.
export function movePages(tiles: PageTile[], ids: Set<string>, boundary: number) {
  const lifted = tiles.filter(t => ids.has(t.uid));
  const keep = (t: PageTile) => !ids.has(t.uid);
  const next = [...tiles.slice(0, boundary).filter(keep), ...lifted, ...tiles.slice(boundary).filter(keep)];
  return next.every((t, i) => t === tiles[i]) ? tiles : next;
}

export async function drawImageSheets(doc: PDFDocument, docs: Map<string, SourceDocument>, tiles: PageTile[], layout: ImageLayout) {
  const original = layout.paper === "Original";
  const perPage = original ? 1 : layout.perPage;
  const margin = layout.margin * 72 / 25.4;
  const gap = 8;
  const cache = new Map<string, PDFImage>();
  let page: PDFPage | undefined;
  for (const [index, tile] of tiles.entries()) {
    const src = docs.get(tile.docId);
    if (!src || src.kind !== "image") throw new Error("Image source unavailable.");
    let image = cache.get(src.id);
    if (!image) {
      image = src.bytes[0] === 137 ? await doc.embedPng(src.bytes) : await doc.embedJpg(src.bytes);
      cache.set(src.id, image);
    }
    const angle = tile.rotationDelta;
    const iw = angle % 180 ? image.height : image.width;
    const ih = angle % 180 ? image.width : image.height;
    const slot = index % perPage;
    if (!page || slot === 0) {
      const [w, h] = layout.paper === "Original" ? [iw * .75 + margin * 2, ih * .75 + margin * 2] : PageSizes[layout.paper];
      if (Math.max(w, h) > 14400) throw new Error("Image too large for original size. Choose a paper size.");
      page = doc.addPage(!original && layout.landscape ? [h, w] : [w, h]);
    }
    const { width, height } = page.getSize();
    const short = Math.floor(Math.sqrt(perPage));
    const cols = width > height ? perPage / short : short;
    const rows = perPage / cols;
    const cw = (width - 2 * margin - gap * (cols - 1)) / cols;
    const ch = (height - 2 * margin - gap * (rows - 1)) / rows;
    if (Math.min(cw, ch) <= 0) throw new Error("Reduce the margins to make room for images.");
    const x = margin + (slot % cols) * (cw + gap);
    const y = height - margin - ch - Math.floor(slot / cols) * (ch + gap);
    const scale = original || layout.mode === "Original" ? .75 :
      (layout.mode === "Fit" ? Math.min : Math.max)(cw / iw, ch / ih);
    const w = iw * scale, h = ih * scale;
    // Rotate around the cell centre. Each crop is confined to its own cell.
    page.pushOperators(pushGraphicsState(), rectangle(x, y, cw, ch), clip(), endPath());
    page.drawImage(image, {
      x: x + (cw - w) / 2 + (angle >= 180 ? w : 0),
      y: y + (ch - h) / 2 + (angle === 90 || angle === 180 ? h : 0),
      width: image.width * scale, height: image.height * scale, rotate: degrees(-angle),
    });
    page.pushOperators(popGraphicsState());
  }
}
