import { Document, PageOrientation, HeadingLevel, ImageRun, Packer, Paragraph, TextRun, Table, TableCell, TableRow, WidthType } from "docx";
import type { WordLine } from "./pdfLines";
import type { PdfPageTextResult, RenderedPdfPage } from "./pdfRasterTools";

function blocks(page: PdfPageTextResult) {
  const lines: WordLine[] = page.lines?.length ? page.lines : page.text.split("\n").map(text => ({ columns: [text], size: 11 }));
  const sizes = lines.map(line => line.size).sort((a, b) => a - b);
  const body = sizes[Math.floor((sizes.length - 1) / 2)] || 11;
  const margin = lines.reduce((min, line) => Math.min(min, line.left ?? 0), Infinity);
  const result: (Table | Paragraph)[] = [];
  for (let i = 0; i < lines.length;) {
    const { columns, size } = lines[i];
    let end = i + 1;
    if (columns.length > 1 && columns.length <= 12) {
      while (end < lines.length && lines[end].columns.length === columns.length) end++;
    }
    if (end > i + 1) {
      result.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: lines[i].starts?.map((x, j, starts) =>
          Math.round(9000 * Math.max(.04, ((starts[j + 1] ?? (page.widthPt ?? 612) - 36) - x) / Math.max(1, (page.widthPt ?? 612) - starts[0] - 36)))),
        rows: lines.slice(i, end).map(line => new TableRow({
          children: line.columns.map(text => new TableCell({ children: [new Paragraph(text)] })),
        })),
      }));
    } else {
      const gap = (lines[i - 1]?.top ?? 0) - (lines[i].top ?? 0);
      const before = Math.min(36, Math.max(0, gap - size * 1.3));
      result.push(new Paragraph({
        children: [new TextRun({ text: columns.join("   "), size: Math.round(Math.max(7, Math.min(44, size)) * 2) })],
        indent: { left: Math.round(Math.min(200, (lines[i].left ?? 0) - margin) * 20) },
        heading: size >= Math.max(15, body * 1.25) ? HeadingLevel.HEADING_2 : undefined,
        spacing: { before: Math.round(before * 20), after: 32 },
      }));
    }
    i = end;
  }
  return result;
}

export async function wordDocument(pages: PdfPageTextResult[], headers: boolean, previews: RenderedPdfPage[]) {
  if (!pages.length) throw new Error("Select at least one page.");
  const images = new Map(previews.map(image => [image.pageNumber, image]));
  const sections = [];
  for (const page of pages) {
    const children = headers ? [new Paragraph({ text: "Page " + page.pageNumber, heading: HeadingLevel.HEADING_1 })] : [];
    const w = page.widthPt, h = page.heightPt;
    const useSize = !!w && !!h && w >= 144 && h >= 144 && Math.max(w, h) <= 1584;
    const image = images.get(page.pageNumber);
    if (image) {
      const availableWidth = useSize ? (w - 72) * 4 / 3 : 580;
      const availableHeight = useSize ? Math.max(32, h - (headers ? 128 : 84)) * 4 / 3 : 770;
      const scale = Math.min(availableWidth / image.widthPx, availableHeight / image.heightPx);
      children.push(new Paragraph({ children: [new ImageRun({
        type: "jpg", data: new Uint8Array(await image.blob.arrayBuffer()),
        transformation: { width: Math.round(scale * image.widthPx), height: Math.round(scale * image.heightPx) },
      })] }));
    }
    const properties = useSize ? {
      page: {
        size: {
          width: Math.round(Math.min(w, h) * 20), height: Math.round(Math.max(w, h) * 20),
          orientation: w > h ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
        },
        margin: { top: 720, bottom: 720, left: 720, right: 720 },
      },
    } : undefined;
    sections.push({ properties, children: [...children, ...(page.text.trim() ? blocks(page) : [])] });
  }
  return Packer.toBlob(new Document({ creator: "Weiber", sections }));
}
