import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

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
}

export async function inspectFilesForWorkbench(
  files: File[]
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
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: false });
      const pdfPages = pdf.getPages();
      docs.push({
        id,
        name: file.name,
        kind: "pdf",
        bytes,
        pageCount: pdfPages.length,
      });

      pdfPages.forEach((p, idx) => {
        const size = p.getSize();
        pages.push({
          uid: `${id}-p${idx}-${Math.random().toString(36).slice(2, 6)}`,
          docId: id,
          docName: file.name,
          sourcePageIndex: idx,
          kind: "pdf",
          widthPt: Math.round(size.width),
          heightPt: Math.round(size.height),
          rotationDelta: 0,
          selected: true,
        });
      });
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
  options: { watermarkText?: string }
): Promise<Uint8Array> {
  const outDoc = await PDFDocument.create();
  const loadedPdfCache = new Map<string, PDFDocument>();

  for (const tile of tiles) {
    const src = docsMap.get(tile.docId);
    if (!src) continue;

    if (src.kind === "pdf") {
      let parsed = loadedPdfCache.get(src.id);
      if (!parsed) {
        parsed = await PDFDocument.load(src.bytes);
        loadedPdfCache.set(src.id, parsed);
      }
      const [copied] = await outDoc.copyPages(parsed, [tile.sourcePageIndex]);
      const currentRot = copied.getRotation().angle;
      copied.setRotation(degrees((currentRot + tile.rotationDelta) % 360));
      outDoc.addPage(copied);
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
