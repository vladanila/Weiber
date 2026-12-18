import { unzipSync } from "fflate";
import type { Content, ContentText, TDocumentDefinitions } from "pdfmake/interfaces";

// Only process the main story and embedded raster files. Never insert imported
// XML into the page, resolve a hyperlink or load an external relationship.
export function unpackWord(bytes: Uint8Array) {
  let budget = 48 * 1024 * 1024;
  const files = unzipSync(bytes, { filter(entry) {
    if (!/^word\/(document\.xml|_rels\/document\.xml\.rels|media\/[^/]+\.(png|jpe?g))$/i.test(entry.name)) return false;
    budget -= entry.originalSize;
    if (budget < 0) throw new Error("This Word document is too large to expand here.");
    return true;
  } });
  if (!files["word/document.xml"]) throw new Error("Select an unencrypted Word .docx file.");
  return files;
}

function xml(bytes: Uint8Array) {
  const source = new TextDecoder().decode(bytes);
  if (/<!DOCTYPE/i.test(source)) throw new Error("Unsupported document XML.");
  const doc = new DOMParser().parseFromString(source, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("The document XML is damaged.");
  return doc;
}

const all = (node: Element | Document, name: string) => Array.from(node.getElementsByTagNameNS("*", name));
const attr = (node: Element | undefined, name: string) =>
  node?.getAttributeNS("*", name) ?? Array.from(node?.attributes ?? []).find(a => a.localName === name)?.value;
const value = (node: Element, name: string) => attr(all(node, name)[0], "val");
function enabled(node: Element, name: string) {
  const flag = all(node, name)[0];
  return flag && !["0", "false", "off"].includes(attr(flag, "val") ?? "");
}

export function wordLayout(bytes: Uint8Array): TDocumentDefinitions {
  const files = unpackWord(bytes);
  const root = all(xml(files["word/document.xml"]), "body")[0];
  if (!root) throw new Error("No Word document body found.");
  const refs = new Map<string, string>();
  const rel = files["word/_rels/document.xml.rels"];
  if (rel) for (const r of all(xml(rel), "Relationship")) {
    const path = attr(r, "Target")?.replace(/^\/word\//, "");
    if (path?.startsWith("media/") && attr(r, "TargetMode") !== "External") refs.set(attr(r, "Id") ?? "", "word/" + path);
  }
  const images: Record<string, string> = {};
  const imageKeys = new Map<string, string>();
  const content: Content[] = [];
  function paragraph(p: Element): Content[] {
    const parts: Content[] = [];
    const style = value(p, "pStyle") ?? "";
    const heading = /^(heading|title)/i.test(style);
    const align = value(p, "jc");
    let text: ContentText[] = [];
    if (all(p, "numPr").length) text.push({ text: "•  " });
    let newPage = !!enabled(p, "pageBreakBefore");
    function flush() {
      if (!text.length) return;
      parts.push({
        text, pageBreak: newPage ? "before" : undefined,
        alignment: align === "center" || align === "right" ? align : align === "both" ? "justify" : "left",
        fontSize: heading ? (/2|3/.test(style) ? 15 : 19) : 11,
        bold: heading, margin: [0, heading ? 6 : 0, 0, 6],
      });
      text = [];
      newPage = false;
    }
    for (const run of all(p, "r")) {
      const size = Number(value(run, "sz")) / 2;
      for (const el of Array.from(run.children)) {
        if (el.localName === "br" && attr(el, "type") === "page") {
          flush();
          newPage = true;
        } else if (["t", "tab", "br", "cr"].includes(el.localName)) {
          const s = el.localName === "t" ? el.textContent ?? "" : el.localName === "tab" ? "    " : "\n";
          text.push({ text: s, ...(enabled(run, "b") && { bold: true }),
            ...(enabled(run, "i") && { italics: true }), ...(enabled(run, "u") && { decoration: "underline" as const }),
            ...(size > 0 && { fontSize: Math.min(90, size) }) });
        } else if (el.localName === "drawing") {
          const file = refs.get(attr(all(el, "blip")[0], "embed") ?? "");
          if (!file || !files[file]) continue;
          flush();
          let id = imageKeys.get(file);
          if (!id) {
            id = "img" + imageKeys.size;
            imageKeys.set(file, id);
            const mime = /\.png$/i.test(file) ? "png" : "jpeg";
            let binary = "";
            const data = files[file];
            for (let i = 0; i < data.length; i += 8192) binary += String.fromCharCode(...data.subarray(i, i + 8192));
            images[id] = "data:image/" + mime + ";base64," + btoa(binary);
          }
          const width = Number(attr(all(el, "extent")[0], "cx")) / 12700;
          parts.push({ image: id, fit: [Math.min(460, width || 360), 610], margin: [0, 4, 0, 8] });
        }
      }
    }
    flush();
    if (newPage) parts.push({ text: " ", pageBreak: "before" });
    if (!parts.length) parts.push({ text: " " });
    return parts;
  }
  for (const block of Array.from(root.children)) {
    if (block.localName === "p") content.push(...paragraph(block));
    if (block.localName !== "tbl") continue;
    const rows = Array.from(block.children).filter(e => e.localName === "tr").map(tr =>
      Array.from(tr.children).filter(e => e.localName === "tc").map(cell => ({ stack: all(cell, "p").flatMap(paragraph) })));
    const n = rows.reduce((max, row) => Math.max(max, row.length), 0);
    if (!n) continue;
    if (n > 40) throw new Error("This Word table is too wide for a PDF page.");
    for (const row of rows) while (row.length < n) row.push({ stack: [] });
    content.push({ table: { widths: Array(n).fill("*"), body: rows }, margin: [0, 4, 0, 10] });
  }
  if (!content.length) throw new Error("No supported paragraphs or tables found.");
  const landscape = attr(all(root, "pgSz")[0], "orient") === "landscape";
  return { pageSize: "A4", pageOrientation: landscape ? "landscape" : "portrait", pageMargins: 44, content, images };
}

export async function wordToPdf(bytes: Uint8Array) {
  const layout = wordLayout(bytes);
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake"), import("pdfmake/build/vfs_fonts"),
  ]);
  pdf.addVirtualFileSystem(fonts);
  return pdf.createPdf(layout).getBlob();
}
