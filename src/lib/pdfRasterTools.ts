import { wordLines, type WordLine } from "./pdfLines";
import { PDFDocument } from "pdf-lib";

export interface PdfInspectionSummary {
  pageCount: number;
  pages: Array<{
    pageNumber: number;
    widthPt: number;
    heightPt: number;
  }>;
}

export interface RenderedPdfPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  widthPx: number;
  heightPx: number;
  blob: Blob;
}

export interface RedactionBox {
  id: string;
  pageNumber: number;
  xPct: number; // 0..1 normalized
  yPct: number; // 0..1 normalized
  wPct: number; // 0..1 normalized
  hPct: number; // 0..1 normalized
}

export async function getPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
    pdfjs.GlobalWorkerOptions.workerSrc = `${basePath}/pdf/pdf.worker.min.mjs`;
  }
  return pdfjs;
}

export function parsePageRange(input: string, totalPages: number): number[] {
  if (!Number.isSafeInteger(totalPages) || totalPages < 1) throw new Error("Invalid PDF page count.");
  const result = new Set<number>();
  for (const part of input.split(",")) {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) throw new Error("Enter pages or ranges such as 1, 3-5.");
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (Math.min(start, end) < 1 || Math.max(start, end) > totalPages) {
      throw new Error(`Choose pages between 1 and ${totalPages}.`);
    }
    const step = start <= end ? 1 : -1;
    for (let page = start; ; page += step) {
      result.add(page);
      if (page === end) break;
    }
  }
  return Array.from(result);
}

export function resolvePageSelection(range: string | null, count: number) {
  try {
    const pages = range === null
      ? Array.from({ length: count }, (_, i) => i + 1)
      : parsePageRange(range, count);
    return { pages, error: null };
  } catch (err) {
    return { pages: [], error: err instanceof Error ? err.message : "Check the page range." };
  }
}

export async function withPdfJsDocument<T>(
  pdfBytes: Uint8Array,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fn: (doc: any) => Promise<T>
): Promise<T> {
  const pdfjs = await getPdfJs();
  const task = pdfjs.getDocument({ data: pdfBytes.slice() });
  try {
    const doc = await task.promise;
    return await fn(doc);
  } finally {
    await task.destroy().catch(() => {});
  }
}

export async function inspectPdfWithPdfJs(
  pdfBytes: Uint8Array
): Promise<PdfInspectionSummary> {
  return withPdfJsDocument(pdfBytes, async (doc) => {
    const pages: PdfInspectionSummary["pages"] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      pages.push({
        pageNumber: i,
        widthPt: Math.round(vp.width),
        heightPt: Math.round(vp.height),
      });
      page.cleanup();
    }
    return { pageCount: doc.numPages, pages };
  });
}

export async function renderSinglePdfPageCanvas(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  doc: any,
  pageNumber: number,
  dpi: number,
  grayscale = false
): Promise<{
  canvas: HTMLCanvasElement;
  widthPt: number;
  heightPt: number;
}> {
  const page = await doc.getPage(pageNumber);
  try {
    const baseVp = page.getViewport({ scale: 1 });
    const rawScale = Math.max(0.25, dpi / 72);
    const maxEdge = 4096;
    const clampedScale = Math.min(
      rawScale,
      maxEdge / Math.max(1, baseVp.width, baseVp.height)
    );
    const vp = page.getViewport({ scale: clampedScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvas, viewport: vp }).promise;

    if (grayscale) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        d[i] = lum;
        d[i + 1] = lum;
        d[i + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    return {
      canvas,
      widthPt: baseVp.width,
      heightPt: baseVp.height,
    };
  } finally {
    page.cleanup();
  }
}

function canvasToBlobSyncAsync(
  canvas: HTMLCanvasElement,
  format: "image/png" | "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas encoding failed"))),
      format,
      quality
    );
  });
}

async function appendCanvasPageToPdf(
  outDoc: PDFDocument,
  canvas: HTMLCanvasElement,
  widthPt: number,
  heightPt: number,
  format: "image/png" | "image/jpeg",
  quality: number
): Promise<void> {
  const blob = await canvasToBlobSyncAsync(canvas, format, quality);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const embedded =
    format === "image/png"
      ? await outDoc.embedPng(bytes)
      : await outDoc.embedJpg(bytes);
  const outPage = outDoc.addPage([widthPt, heightPt]);
  outPage.drawImage(embedded, {
    x: 0,
    y: 0,
    width: widthPt,
    height: heightPt,
  });
}

export async function rasterizePdfPages(
  pdfBytes: Uint8Array,
  options: {
    pageNumbers: number[];
    dpi: number;
    format: "image/png" | "image/webp" | "image/jpeg";
    quality: number;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<RenderedPdfPage[]> {
  return withPdfJsDocument(pdfBytes, async (doc) => {
    const validPages = options.pageNumbers.filter(
      (p) => p >= 1 && p <= doc.numPages
    );
    const out: RenderedPdfPage[] = [];
    const q = Math.max(0.1, Math.min(1, options.quality / 100));

    for (let i = 0; i < validPages.length; i++) {
      const pageNo = validPages[i];
      const { canvas, widthPt, heightPt } = await renderSinglePdfPageCanvas(
        doc,
        pageNo,
        options.dpi
      );
      const blob = await canvasToBlobSyncAsync(canvas, options.format, q);
      out.push({
        pageNumber: pageNo,
        widthPt: Math.round(widthPt),
        heightPt: Math.round(heightPt),
        widthPx: canvas.width,
        heightPx: canvas.height,
        blob,
      });
      options.onProgress?.(i + 1, validPages.length);
    }

    return out;
  });
}

export async function redactAndFlattenPdf(
  pdfBytes: Uint8Array,
  options: {
    boxes: RedactionBox[];
    dpi: number;
    fillColor: string;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<Uint8Array> {
  return withPdfJsDocument(pdfBytes, async (doc) => {
    const outDoc = await PDFDocument.create({ updateMetadata: false });

    for (let p = 1; p <= doc.numPages; p++) {
      const { canvas, widthPt, heightPt } = await renderSinglePdfPageCanvas(
        doc,
        p,
        options.dpi
      );
      const ctx = canvas.getContext("2d");
      const pageBoxes = options.boxes.filter((b) => b.pageNumber === p);
      if (ctx && pageBoxes.length > 0) {
        ctx.fillStyle = options.fillColor;
        for (const box of pageBoxes) {
          ctx.fillRect(
            box.xPct * canvas.width,
            box.yPct * canvas.height,
            box.wPct * canvas.width,
            box.hPct * canvas.height
          );
        }
      }

      await appendCanvasPageToPdf(outDoc, canvas, widthPt, heightPt, "image/png", 1);
      options.onProgress?.(p, doc.numPages);
    }

    return outDoc.save({ useObjectStreams: true });
  });
}

export async function compressPdfViaRaster(
  pdfBytes: Uint8Array,
  options: {
    dpi: number;
    jpegQuality: number;
    grayscale: boolean;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  return withPdfJsDocument(pdfBytes, async (doc) => {
    const outDoc = await PDFDocument.create({ updateMetadata: false });
    const q = Math.max(0.15, Math.min(0.95, options.jpegQuality / 100));

    for (let p = 1; p <= doc.numPages; p++) {
      const { canvas, widthPt, heightPt } = await renderSinglePdfPageCanvas(
        doc,
        p,
        options.dpi,
        options.grayscale
      );
      await appendCanvasPageToPdf(outDoc, canvas, widthPt, heightPt, "image/jpeg", q);
      options.onProgress?.(p, doc.numPages);
    }

    const bytes = await outDoc.save({ useObjectStreams: true });
    return { bytes, pageCount: doc.numPages };
  });
}

export interface PdfPageTextResult {
  lines?: WordLine[];
  widthPt?: number;
  heightPt?: number;
  pageNumber: number;
  text: string;
  wordCount: number;
  charCount: number;
}

export async function extractPdfTextByPage(
  pdfBytes: Uint8Array,
  onProgress?: (done: number, total: number) => void
): Promise<PdfPageTextResult[]> {
  return withPdfJsDocument(pdfBytes, async (doc) => {
    const results: PdfPageTextResult[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      try {
        const content = await page.getTextContent();
        const items = content.items as Array<{
          str?: string;
          hasEOL?: boolean;
          transform?: number[];
        }>;
        const lines: string[] = [];
        let current = "";
        let lastY: number | null = null;

        for (const item of items) {
          const piece = item.str ?? "";
          const y = Array.isArray(item.transform) ? item.transform[5] : null;
          if (
            lastY !== null &&
            y !== null &&
            Math.abs(y - lastY) > 4 &&
            current.trim().length > 0
          ) {
            lines.push(current.trimEnd());
            current = "";
          }
          current += piece;
          if (item.hasEOL) {
            lines.push(current.trimEnd());
            current = "";
          } else if (piece && !piece.endsWith(" ")) {
            current += " ";
          }
          if (y !== null) lastY = y;
        }
        if (current.trim().length > 0) {
          lines.push(current.trimEnd());
        }

        const cleanText = lines
          .join("\n")
          .replace(/[ \t]+\n/g, "\n")
          .trim();
        const words = cleanText
          ? cleanText.split(/\s+/).filter(Boolean).length
          : 0;

        results.push({
          pageNumber: i,
          text: cleanText,
          lines: wordLines(items),
          widthPt: page.view[2] - page.view[0],
          heightPt: page.view[3] - page.view[1],
          wordCount: words,
          charCount: cleanText.length,
        });
      } finally {
        page.cleanup();
      }
      onProgress?.(i, doc.numPages);
    }
    return results;
  });
}

/**
 * Generates an image-heavy 2-page PDF (~500 KB - 1 MB) locally in memory
 * so PDF Compressor demonstrates dramatic DPI / JPEG savings cleanly.
 */
export async function generateHeavySamplePdfFile(): Promise<File> {
  const doc = await PDFDocument.create({ updateMetadata: false });

  for (let p = 1; p <= 2; p++) {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 2000;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, p === 1 ? "#0b132b" : "#1f1235");
    grad.addColorStop(0.5, "#1d3557");
    grad.addColorStop(1, p === 1 ? "#2dd4bf" : "#f59e0b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle rich high-frequency noise circles so lossless PNG embedding has hefty weight
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc(
        ((i * 271 + p * 97) % 1400) + 100,
        ((i * 337 + p * 141) % 1800) + 100,
        36 + ((i * 19) % 110),
        0,
        Math.PI * 2
      );
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255, 255, 255, 0.12)" : "rgba(45, 212, 191, 0.14)";
      ctx.fill();
    }

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 76px sans-serif";
    ctx.fillText(`WEIBER PDF SAMPLE · PAGE ${p}`, 96, 190);
    ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
    ctx.font = "36px monospace";
    ctx.fillText("CONFIDENTIAL TOKEN: WBR-8842-LOCAL", 96, 275);
    ctx.fillText("Contact: demo-internal@weiber.local", 96, 335);
    ctx.font = "30px sans-serif";
    ctx.fillText("High-resolution embedded PNG raster source for offline PDF tools.", 96, 420);

    const pngBlob = await canvasToBlobSyncAsync(canvas, "image/png", 1);
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
    const embedded = await doc.embedPng(pngBytes);
    const page = doc.addPage([612, 792]);
    page.drawImage(embedded, { x: 0, y: 0, width: 612, height: 792 });
  }

  const outBytes = await doc.save();
  const copy = new Uint8Array(outBytes.byteLength);
  copy.set(outBytes);
  return new File([copy], "weiber-heavy-sample.pdf", {
    type: "application/pdf",
  });
}
