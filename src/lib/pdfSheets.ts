import { strToU8, zipSync } from "fflate";
import type { PdfPageTextResult } from "./pdfRasterTools";

export interface Sheet { name: string; rows: string[][] }

export function findTables(pages: PdfPageTextResult[]): Sheet[] {
  const sheets: Sheet[] = [];
  for (const page of pages) {
    let current: Sheet | undefined, previousY: number | undefined;
    let count = 0;
    for (const line of page.lines ?? []) {
      const cells = line.columns;
      if (cells.length < 2) {
        current = undefined;
        continue;
      }
      if (!current || current.rows[0].length !== cells.length ||
          (previousY !== undefined && line.top !== undefined && previousY - line.top > line.size * 4)) {
        current = { name: "Page " + page.pageNumber + " - " + (++count), rows: [] };
        sheets.push(current);
      }
      current.rows.push(cells);
      previousY = line.top;
    }
  }
  return sheets;
}

function col(index: number) {
  let label = "";
  for (let n = index + 1; n; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(65 + (n - 1) % 26) + label;
  return label;
}
const escapeXml = (s: string) => s.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Inline string cells preserve identifiers and cannot execute spreadsheet formulas.
export function excelFile(sheets: Sheet[]): Blob {
  if (!sheets.length) throw new Error("No columns found. Try OCR for scanned pages.");
  const base = "http://schemas.openxmlformats.org/";
  const main = base + "spreadsheetml/2006/main";
  const rels = base + "officeDocument/2006/relationships";
  const types = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const files: Record<string, Uint8Array> = {};
  function add(path: string, body: string) {
    files[path] = strToU8('<?xml version="1.0" encoding="UTF-8"?>' + body);
  }
  function relationships(path: string, items: string) {
    add(path, '<Relationships xmlns="' + base + 'package/2006/relationships">' + items + '</Relationships>');
  }
  relationships("_rels/.rels", '<Relationship Id="rId1" Type="' + rels + '/officeDocument" Target="xl/workbook.xml"/>');
  let entries = "", links = "", parts = "";
  sheets.forEach((sheet, index) => {
    const id = index + 1, target = "worksheets/sheet" + id + ".xml";
    entries += '<sheet name="' + escapeXml(sheet.name) + '" sheetId="' + id + '" r:id="rId' + id + '"/>';
    links += '<Relationship Id="rId' + id + '" Type="' + rels + '/worksheet" Target="' + target + '"/>';
    parts += '<Override PartName="/xl/' + target + '" ContentType="' + types + 'worksheet+xml"/>';
    const rows = sheet.rows.map((row, y) => {
      if (row.length > 16384 || y >= 1048576) throw new Error("This table exceeds Excel’s sheet limits.");
      const cells = row.map((v, x) => {
        if (v.length > 32767) throw new Error("A cell is too long for Excel.");
        return '<c r="' + col(x) + (y + 1) + '" t="inlineStr"><is><t xml:space="preserve">' +
          escapeXml(v.replace(/_x([a-f0-9]{4})_/gi, "_x005F_x$1_")) + '</t></is></c>';
      });
      return '<row r="' + (y + 1) + '">' + cells.join("") + '</row>';
    });
    add("xl/" + target, '<worksheet xmlns="' + main + '"><sheetFormatPr defaultColWidth="20" defaultRowHeight="15"/><sheetData>' + rows.join("") + '</sheetData></worksheet>');
  });
  relationships("xl/_rels/workbook.xml.rels", links);
  add("xl/workbook.xml", '<workbook xmlns="' + main + '" xmlns:r="' + rels + '"><sheets>' + entries + '</sheets></workbook>');
  add("[Content_Types].xml", '<Types xmlns="' + base + 'package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' +
    types + 'sheet.main+xml"/>' + parts + '</Types>');
  return new Blob([zipSync(files).slice()], { type: types + "sheet" });
}
