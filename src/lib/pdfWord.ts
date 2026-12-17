import { Document, HeadingLevel, ImageRun, Packer, Paragraph, Table, TableCell, TableRow, WidthType } from "docx";
import type { PdfPageTextResult, RenderedPdfPage } from "./pdfRasterTools";

function blocks(page: PdfPageTextResult) {
  const lines = page.lines?.length ? page.lines : page.text.split("\n").map(text => ({ columns: [text], size: 11 }));
  const sizes = lines.map(line => line.size).sort((a, b) => a - b);
  const body = sizes[Math.floor((sizes.length - 1) / 2)] || 11;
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
        rows: lines.slice(i, end).map(line => new TableRow({
          children: line.columns.map(text => new TableCell({ children: [new Paragraph(text)] })),
        })),
      }));
    } else {
      result.push(new Paragraph({
        text: columns.join("   "),
        heading: size >= Math.max(15, body * 1.25) ? HeadingLevel.HEADING_2 : undefined,
        spacing: { after: 60 },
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
    const image = images.get(page.pageNumber);
    if (image) {
      const scale = Math.min(580 / image.widthPx, 770 / image.heightPx);
      children.push(new Paragraph({ children: [new ImageRun({
        type: "jpg", data: new Uint8Array(await image.blob.arrayBuffer()),
        transformation: { width: Math.round(scale * image.widthPx), height: Math.round(scale * image.heightPx) },
      })] }));
    }
    sections.push({ children: [...children, ...(page.text.trim() ? blocks(page) : [])] });
  }
  return Packer.toBlob(new Document({ creator: "Weiber", sections }));
}
