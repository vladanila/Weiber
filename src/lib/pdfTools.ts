import { drawImageSheets, type ImageLayout } from "./imageLayout";
import {
  PDFArray, PDFDict, PDFDocument, PDFName, PDFRef, PDFStream,
  StandardFonts, degrees, rgb, type PDFObject,
} from "pdf-lib";

export interface SourceDocument {
  id: string;
  name: string;
  kind: "pdf" | "image";
  bytes: Uint8Array;
  pageCount: number;
}

export interface PageTile {
  uid: string;
  docId: string;
  docName: string;
  sourcePageIndex: number; // 0-based for PDF, 0 for image
  kind: "pdf" | "image";
  widthPt: number;
  heightPt: number;
  rotationDelta: number; // 0 | 90 | 180 | 270
  selected: boolean;
  // In Merge PDF a single cover represents all pages of a source file.
  wholePdfPages?: number;
}

export async function inspectFilesForWorkbench(
  files: File[], mode: "pages" | "files" = "pages"
): Promise<{ docs: SourceDocument[]; pages: PageTile[] }> {
  const docs: SourceDocument[] = [];
  const pages: PageTile[] = [];

  for (const file of files) {
    const ab = await file.arrayBuffer();
    const bytes = new Uint8Array(ab);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: false, updateMetadata: false });
      const pdfPages = pdf.getPages();
      if (mode === "files" && !pdfPages.length) throw new Error(file.name + " has no pages to merge.");
      docs.push({
        id,
        name: file.name,
        kind: "pdf",
        bytes,
        pageCount: pdfPages.length,
      });

      const thumbnails = mode === "files" ? pdfPages.slice(0, 1) : pdfPages;
      thumbnails.forEach((p, idx) => {
        const size = p.getSize();
        pages.push({
          uid: `${id}-p${idx}-${Math.random().toString(36).slice(2, 6)}`,
          docId: id,
          docName: file.name,
          sourcePageIndex: idx,
          wholePdfPages: mode === "files" ? pdfPages.length : undefined,
          kind: "pdf",
          widthPt: Math.round(size.width),
          heightPt: Math.round(size.height),
          rotationDelta: 0,
          selected: true,
        });
      });
    } else if (mode === "files") {
      throw new Error("Choose PDF files to merge.");
    } else if (
      file.type === "image/png" ||
      file.type === "image/jpeg" ||
      /\.(png|jpe?g)$/i.test(file.name)
    ) {
      const tempDoc = await PDFDocument.create();
      const embedded =
        file.type === "image/png" || file.name.toLowerCase().endsWith(".png")
          ? await tempDoc.embedPng(bytes)
          : await tempDoc.embedJpg(bytes);
      const dims = embedded.scaleToFit(540, 720);

      docs.push({
        id,
        name: file.name,
        kind: "image",
        bytes,
        pageCount: 1,
      });

      pages.push({
        uid: `${id}-img-${Math.random().toString(36).slice(2, 6)}`,
        docId: id,
        docName: file.name,
        sourcePageIndex: 0,
        kind: "image",
        widthPt: Math.round(dims.width + 72),
        heightPt: Math.round(dims.height + 72),
        rotationDelta: 0,
        selected: true,
      });
    } else {
      throw new Error(`Unsupported file "${file.name}". Use PDF, PNG, or JPEG.`);
    }
  }

  return { docs, pages };
}

export async function assemblePdfDocument(
  docsMap: Map<string, SourceDocument>,
  tiles: PageTile[],
  options: { watermarkText?: string; layout?: ImageLayout }
): Promise<Uint8Array> {
  const outDoc = await PDFDocument.create({ updateMetadata: false });
  const loadedPdfCache = new Map<string, PDFDocument>();

  if (options.layout) {
    await drawImageSheets(outDoc, docsMap, tiles, options.layout);
  } else for (const tile of tiles) {
    const src = docsMap.get(tile.docId);
    if (!src) continue;

    if (src.kind === "pdf") {
      let parsed = loadedPdfCache.get(src.id);
      if (!parsed) {
        parsed = await PDFDocument.load(src.bytes, { updateMetadata: false });
        loadedPdfCache.set(src.id, parsed);
      }
      const indices = tile.wholePdfPages ? parsed.getPageIndices() : [tile.sourcePageIndex];
      for (const copied of await outDoc.copyPages(parsed, indices)) {
        const currentRot = copied.getRotation().angle;
        copied.setRotation(degrees((currentRot + tile.rotationDelta) % 360));
        outDoc.addPage(copied);
      }
    } else {
      const isPng = src.name.toLowerCase().endsWith(".png");
      const img = isPng
        ? await outDoc.embedPng(src.bytes)
        : await outDoc.embedJpg(src.bytes);
      const dims = img.scaleToFit(540, 720);
      const page = outDoc.addPage([dims.width + 72, dims.height + 72]);
      page.drawImage(img, {
        x: 36,
        y: 36,
        width: dims.width,
        height: dims.height,
      });
      if (tile.rotationDelta !== 0) {
        page.setRotation(degrees(tile.rotationDelta));
      }
    }
  }

  const wm = options.watermarkText?.trim();
  if (wm) {
    const font = await outDoc.embedFont(StandardFonts.HelveticaBold);
    for (const page of outDoc.getPages()) {
      const { width, height } = page.getSize();
      const fontSize = Math.max(24, Math.min(48, Math.round(width / 12)));
      const textWidth = font.widthOfTextAtSize(wm, fontSize);
      page.drawText(wm, {
        x: Math.max(24, (width - textWidth * 0.7) / 2),
        y: height / 2 - fontSize / 2,
        size: fontSize,
        font,
        color: rgb(0.45, 0.45, 0.5),
        opacity: 0.28,
        rotate: degrees(35),
      });
    }
  }

  return outDoc.save();
}

export async function generateSamplePdfFile(): Promise<File> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const pagesMeta = [
    {
      title: "Weiber Studio — Page 1",
      subtitle: "Local-First PDF Workbench Sample",
      body: "Reorder, rotate, duplicate, watermark, or extract pages strictly inside browser memory.",
      accent: rgb(0.18, 0.83, 0.75),
    },
    {
      title: "Architecture Spec — Page 2",
      subtitle: "Zero Server Uploads",
      body: "Generated via pdf-lib in TypeScript with zero external network calls or telemetry.",
      accent: rgb(0.22, 0.74, 0.97),
    },
    {
      title: "Export Checklist — Page 3",
      subtitle: "Ready to Merge or Split",
      body: "Add extra PDFs or PNG/JPEG images to combine them into a single portable document.",
      accent: rgb(0.96, 0.62, 0.04),
    },
  ];

  for (const item of pagesMeta) {
    const page = doc.addPage([612, 792]);
    page.drawRectangle({
      x: 0,
      y: 778,
      width: 612,
      height: 14,
      color: item.accent,
    });
    page.drawText(item.title, {
      x: 56,
      y: 700,
      size: 28,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    page.drawText(item.subtitle, {
      x: 56,
      y: 668,
      size: 15,
      font: fontBold,
      color: item.accent,
    });
    page.drawText(item.body, {
      x: 56,
      y: 620,
      size: 12,
      font: fontReg,
      maxWidth: 490,
      color: rgb(0.25, 0.3, 0.38),
    });
  }

  const bytes = await doc.save();
  return new File([bytes.slice()], "weiber-sample-3pages.pdf", {
    type: "application/pdf",
  });
}

export interface PdfMetadataFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
  pageCount: number;
}

export async function readPdfMetadata(
  pdfBytes: Uint8Array
): Promise<PdfMetadataFields> {
  const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const cDate = doc.getCreationDate();
  const mDate = doc.getModificationDate();
  return {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
    creator: doc.getCreator() ?? "",
    producer: doc.getProducer() ?? "",
    creationDate: cDate ? cDate.toISOString() : "—",
    modificationDate: mDate ? mDate.toISOString() : "—",
    pageCount: doc.getPageCount(),
  };
}

// Removing a reference alone leaves the old stream in pdf-lib's serialized
// object table. Retain only objects reachable from the remaining trailer.
async function removeDocumentMetadata(doc: PDFDocument): Promise<Uint8Array> {
  const { context } = doc;
  delete context.trailerInfo.Info;
  const metadata = PDFName.of("Metadata");
  const pending: PDFObject[] = Object.values(context.trailerInfo).filter(
    (value): value is PDFObject => value !== undefined
  );
  const seen = new Set<PDFObject>();
  while (pending.length) {
    const item = pending.pop()!;
    if (seen.has(item)) continue;
    seen.add(item);
    if (item instanceof PDFRef) {
      const target = context.lookup(item);
      if (target) pending.push(target);
    } else if (item instanceof PDFStream) {
      pending.push(item.dict);
    } else if (item instanceof PDFDict) {
      // A form field or resource may also have the name "Metadata".
      if (item.lookup(metadata) instanceof PDFStream) item.delete(metadata);
      for (const value of item.values()) pending.push(value);
    } else if (item instanceof PDFArray) {
      for (const value of item.asArray()) pending.push(value);
    }
  }
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!seen.has(ref)) context.delete(ref);
  }
  return doc.save({ updateFieldAppearances: false, addDefaultPage: false });
}

export async function updatePdfMetadata(
  pdfBytes: Uint8Array,
  fields: Partial<
    Pick<
      PdfMetadataFields,
      "title" | "author" | "subject" | "keywords" | "creator" | "producer"
    >
  >,
  stripAll = false
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  if (stripAll) return removeDocumentMetadata(doc);
  if (fields.title !== undefined) doc.setTitle(fields.title);
  if (fields.author !== undefined) doc.setAuthor(fields.author);
  if (fields.subject !== undefined) doc.setSubject(fields.subject);
  if (fields.keywords !== undefined) {
    doc.setKeywords(fields.keywords.split(",").map((s) => s.trim()).filter(Boolean));
  }
  if (fields.creator !== undefined) doc.setCreator(fields.creator);
  if (fields.producer !== undefined) doc.setProducer(fields.producer);
  doc.setModificationDate(new Date());
  return doc.save({ useObjectStreams: true });
}

export interface PdfSplitChunkSpec {
  id: string;
  label: string;
  filename: string;
  pages: number[]; // 1-based page numbers
}

export interface PdfSplitOutputFile {
  id: string;
  filename: string;
  pageNumbers: number[];
  bytes: Uint8Array;
}

export function buildSplitChunkSpecs(
  totalPages: number,
  mode: "every-page" | "every-n" | "ranges",
  everyN: number,
  rangeInput: string,
  baseName = "document"
): PdfSplitChunkSpec[] {
  const stem = baseName.replace(/\.pdf$/i, "") || "document";

  if (mode === "every-page") {
    return Array.from({ length: totalPages }, (_, i) => {
      const p = i + 1;
      return {
        id: `p-${p}`,
        label: `Page ${p}`,
        filename: `${stem}-page-${p}.pdf`,
        pages: [p],
      };
    });
  }

  if (mode === "every-n") {
    const step = Math.max(1, Math.min(totalPages, Math.floor(everyN) || 1));
    const chunks: PdfSplitChunkSpec[] = [];
    for (let start = 1; start <= totalPages; start += step) {
      const end = Math.min(totalPages, start + step - 1);
      const pages = Array.from(
        { length: end - start + 1 },
        (_, idx) => start + idx
      );
      chunks.push({
        id: `chunk-${start}-${end}`,
        label: start === end ? `Page ${start}` : `Pages ${start}–${end}`,
        filename:
          start === end
            ? `${stem}-page-${start}.pdf`
            : `${stem}-pages-${start}-${end}.pdf`,
        pages,
      });
    }
    return chunks;
  }

  // Custom ranges: comma separates output PDF files, e.g. "1-2, 3"
  const groups = rangeInput
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: PdfSplitChunkSpec[] = [];

  groups.forEach((group, groupIdx) => {
    const tokens = group.split(/\s+/).filter(Boolean);
    const pages: number[] = [];
    for (const token of tokens) {
      const m = token.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const a = Math.max(1, Math.min(totalPages, Number(m[1])));
        const b = Math.max(1, Math.min(totalPages, Number(m[2])));
        const dir = a <= b ? 1 : -1;
        for (let p = a; dir > 0 ? p <= b : p >= b; p += dir) {
          pages.push(p);
        }
      } else {
        const num = Number(token);
        if (Number.isInteger(num) && num >= 1 && num <= totalPages) {
          pages.push(num);
        }
      }
    }
    if (pages.length > 0) {
      chunks.push({
        id: `range-${groupIdx + 1}`,
        label: `Part ${groupIdx + 1} (${group})`,
        filename: `${stem}-part-${groupIdx + 1}.pdf`,
        pages,
      });
    }
  });

  return chunks;
}

export async function splitPdfIntoFiles(
  pdfBytes: Uint8Array,
  specs: PdfSplitChunkSpec[]
): Promise<PdfSplitOutputFile[]> {
  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false, updateMetadata: false });
  const results: PdfSplitOutputFile[] = [];

  for (const spec of specs) {
    const outDoc = await PDFDocument.create({ updateMetadata: false });
    const zeroIndices = spec.pages
      .map((p) => p - 1)
      .filter((idx) => idx >= 0 && idx < srcDoc.getPageCount());
    if (zeroIndices.length === 0) continue;

    const copied = await outDoc.copyPages(srcDoc, zeroIndices);
    for (const page of copied) outDoc.addPage(page);
    const bytes = await outDoc.save({ useObjectStreams: true });
    results.push({
      id: spec.id,
      filename: spec.filename,
      pageNumbers: spec.pages,
      bytes,
    });
  }

  return results;
}

export interface PdfSignaturePlacement {
  id: string;
  pageNumber: number; // 1-based
  xPct: number; // 0..1 from left
  yPct: number; // 0..1 from top
  widthPct: number; // fraction of page width
  aspectRatio: number; // width / height of signature image
  pngBytes: Uint8Array;
}

export async function stampSignaturesOnPdf(
  pdfBytes: Uint8Array,
  placements: PdfSignaturePlacement[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false, updateMetadata: false });
  const pages = doc.getPages();

  for (const item of placements) {
    const targetPage = pages[item.pageNumber - 1];
    if (!targetPage) continue;
    const pngImage = await doc.embedPng(item.pngBytes);
    const { width: pageW, height: pageH } = targetPage.getSize();
    const drawW = Math.max(24, Math.min(pageW, item.widthPct * pageW));
    const drawH = drawW / Math.max(0.2, item.aspectRatio);
    const drawX = Math.max(0, Math.min(pageW - drawW, item.xPct * pageW));
    const topY = item.yPct * pageH;
    const drawY = Math.max(0, Math.min(pageH - drawH, pageH - topY - drawH));

    targetPage.drawImage(pngImage, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  return doc.save({ useObjectStreams: true });
}

export interface PdfWatermarkOptions {
  text: string;
  opacity: number; // 0.05..0.9
  fontSize: number;
  rotationDeg: number;
  colorHex: string;
}

function hexToRgbNorm(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 0.4, g: 0.4, b: 0.4 };
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

export async function watermarkPdfFile(
  file: File,
  options: PdfWatermarkOptions
): Promise<Uint8Array> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const { r, g, b } = hexToRgbNorm(options.colorHex);
  const label = options.text.trim() || "CONFIDENTIAL";

  for (const page of pdfDoc.getPages()) {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);
    page.drawText(label, {
      x: Math.max(24, (width - textWidth * Math.cos((options.rotationDeg * Math.PI) / 180)) / 2),
      y: height / 2,
      size: options.fontSize,
      font,
      color: rgb(r, g, b),
      opacity: Math.min(0.95, Math.max(0.05, options.opacity)),
      rotate: degrees(options.rotationDeg),
    });
  }
  return pdfDoc.save();
}

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "top-right";

export async function addPageNumbersToPdf(
  file: File,
  options: {
    position: PageNumberPosition;
    fontSize: number;
    startNumber: number;
    format: "page-of" | "number-only";
  }
): Promise<Uint8Array> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const num = options.startNumber + idx;
    const text =
      options.format === "page-of"
        ? `Page ${num} of ${options.startNumber + total - 1}`
        : `${num}`;
    const textW = font.widthOfTextAtSize(text, options.fontSize);
    const margin = 28;

    let x = (width - textW) / 2;
    if (options.position.endsWith("right")) x = width - textW - margin;
    if (options.position.endsWith("left")) x = margin;

    const y = options.position.startsWith("top") ? height - margin - options.fontSize : margin;

    page.drawText(text, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(0.2, 0.22, 0.28),
    });
  });

  return pdfDoc.save();
}

export async function flattenPdfFile(file: File): Promise<{
  bytes: Uint8Array;
  fieldCount: number;
}> {
  const input = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(input, { updateMetadata: false });
  let fieldCount = 0;
  try {
    const form = pdfDoc.getForm();
    fieldCount = form.getFields().length;
    if (fieldCount > 0) {
      form.flatten();
    }
  } catch {
    // Document may not have an AcroForm
  }
  const bytes = await pdfDoc.save();
  return { bytes, fieldCount };
}

export interface PdfAnnotationBox {
  id: string;
  pageNumber: number; // 1-based
  kind: "highlight" | "note";
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  text?: string;
}

export async function annotatePdfFile(
  file: File,
  annotations: PdfAnnotationBox[]
): Promise<Uint8Array> {
  const input = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(input, { updateMetadata: false });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  for (const ann of annotations) {
    const page = pages[ann.pageNumber - 1];
    if (!page) continue;
    const { width, height } = page.getSize();
    const x = ann.xPct * width;
    const w = Math.max(18, ann.wPct * width);
    const h = Math.max(14, ann.hPct * height);
    const y = height - (ann.yPct + ann.hPct) * height;

    if (ann.kind === "highlight") {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: rgb(0.98, 0.85, 0.22),
        opacity: 0.38,
      });
    } else {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: rgb(1, 0.97, 0.82),
        borderColor: rgb(0.85, 0.55, 0.12),
        borderWidth: 1,
      });
      const label = (ann.text ?? "Note").slice(0, 60);
      page.drawText(label, {
        x: x + 6,
        y: y + h - 14,
        size: 10,
        font,
        color: rgb(0.18, 0.14, 0.08),
      });
    }
  }

  return pdfDoc.save();
}

export async function stripPdfMetadata(file: File): Promise<Uint8Array> {
  const input = new Uint8Array(await file.arrayBuffer());
  return updatePdfMetadata(input, {}, true);
}

export async function getPdfPageCount(file: File): Promise<number> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  return doc.getPageCount();
}

export async function rotatePdfPages(
  file: File,
  angleDeg: 90 | 180 | 270,
  pageNumbers: number[] | "all"
): Promise<Uint8Array> {
  const input = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(input, { updateMetadata: false });
  const pages = pdfDoc.getPages();
  if (pageNumbers !== "all" && (!pageNumbers.length ||
      pageNumbers.some((n) => !Number.isInteger(n) || n < 1 || n > pages.length))) {
    throw new Error(`Choose pages between 1 and ${pages.length}.`);
  }
  const targetSet = pageNumbers === "all" ? null : new Set(pageNumbers);

  pages.forEach((page, idx) => {
    if (!targetSet || targetSet.has(idx + 1)) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angleDeg) % 360));
    }
  });
  return pdfDoc.save();
}

export async function duplicatePdfPages(
  file: File,
  sourcePageNumber: number,
  copies: number
): Promise<Uint8Array> {
  const input = new Uint8Array(await file.arrayBuffer());
  const srcDoc = await PDFDocument.load(input, { updateMetadata: false });
  const total = srcDoc.getPageCount();
  const targetIdx = Math.min(Math.max(0, sourcePageNumber - 1), total - 1);
  const count = Math.min(20, Math.max(1, copies));

  const outDoc = await PDFDocument.create({ updateMetadata: false });
  for (let i = 0; i < total; i++) {
    const [copied] = await outDoc.copyPages(srcDoc, [i]);
    outDoc.addPage(copied);
    if (i === targetIdx) {
      for (let c = 0; c < count; c++) {
        const [dup] = await outDoc.copyPages(srcDoc, [i]);
        outDoc.addPage(dup);
      }
    }
  }
  return outDoc.save();
}
