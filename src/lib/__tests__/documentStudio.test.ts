import { expect, it } from "vitest";
import { strFromU8, unzipSync, zipSync } from "fflate";
import { classifyFileInput } from "@/data/catalog";
import { searchTools } from "../toolSearch";
import { highlightChanges, selectPages } from "../documentMedia";
import { wordLines } from "../pdfLines";
import { excelFile, findTables } from "../pdfSheets";
import { unpackWord } from "../wordPdf";
import { wordDocument } from "../pdfWord";

it.each([
  ["word to pdf", "word-to-pdf"], ["pdf to word", "pdf-to-text"], ["scan to word", "pdf-ocr"],
  ["pdf to excel", "pdf-to-excel"], ["unlock pdf", "pdf-password"], ["compare pdf", "pdf-compare"],
  ["extract images from pdf", "pdf-extract-images"],
])("routes %s to the right editor", (query, target) => expect(searchTools(query)[0].slug).toBe(target));

it("routes Word documents and scanned pictures from the home picker", () => {
  expect(classifyFileInput(new File([], "REPORT.DOCX")).matchedTools[0].slug).toBe("word-to-pdf");
  expect(classifyFileInput(new File([], "scan.png")).matchedTools.map(t => t.slug)).toContain("pdf-ocr");
});

it("handles reordered, repeated and out-of-bounds page selections", () => {
  expect(selectPages("3-2,1,2", 3)).toEqual([3, 2, 1]);
  expect(selectPages(" ", 2)).toEqual([1, 2]);
  expect(() => selectPages("0", 3)).toThrow();
});

it("groups out-of-order columns into two editable rows and preserves identifiers", async () => {
  const cell = (str: string, x: number, y: number) => ({ str, width: 20, height: 12, transform: [1, 0, 0, 1, x, y] });
  const lines = wordLines([cell("0012", 20, 80), cell("ID", 20, 100), cell("A & B", 160, 100), cell("=1+1", 160, 81)]);
  expect(lines.map(l => l.columns)).toEqual([["ID", "A & B"], ["0012", "=1+1"]]);
  const page = { pageNumber: 3, text: "Report", lines, charCount: 6, wordCount: 1, widthPt: 700, heightPt: 500 };
  const sheets = findTables([page, { ...page, pageNumber: 4 }]);
  expect(sheets).toHaveLength(2);
  const files = unzipSync(new Uint8Array(await excelFile(sheets).arrayBuffer()));
  const first = strFromU8(files["xl/worksheets/sheet1.xml"]);
  expect(first).toContain("0012");
  expect(first).toContain("A &amp; B");
  expect(first).toContain("=1+1");
  expect(first).not.toContain("<f>");
  expect(strFromU8(files["xl/workbook.xml"])).toContain("Page 4");
  const word = unpackWord(new Uint8Array(await (await wordDocument([page], false, [])).arrayBuffer()));
  const xml = strFromU8(word["word/document.xml"]);
  expect(xml).toContain("<w:tbl>");
  expect(xml).toContain('w:w="14000"');
  expect(xml).toContain('w:orient="landscape"');
});
it("handles columns past Z and refuses empty exports", async () => {
  expect(() => excelFile([])).toThrow("No columns");
  const file = excelFile([{ name: "Report", rows: [Array(27).fill("_x000A_")] }]);
  const xml = strFromU8(unzipSync(new Uint8Array(await file.arrayBuffer()))["xl/worksheets/sheet1.xml"]);
  expect(xml).toContain('r="AA1"');
  expect(xml).toContain("_x005F_x000A_");
});
it("ignores scripts and unused archive entries when opening Word", () => {
  const files = unpackWord(zipSync({ "word/document.xml": new Uint8Array([1]), "word/vbaProject.bin": new Uint8Array([2]) }));
  expect(Object.keys(files)).toEqual(["word/document.xml"]);
  expect(() => unpackWord(zipSync({}))).toThrow("docx");
});
it("compares rendered pixels with a threshold and distinct highlights", () => {
  const a = new Uint8ClampedArray([2, 3, 4, 255, 255, 255, 255, 255]);
  const b = new Uint8ClampedArray([4, 3, 4, 255, 0, 0, 0, 255]);
  expect(highlightChanges(a, a.slice())).toBe(0);
  expect(highlightChanges(a, b)).toBe(1);
  expect(a[0]).toBe(2);
  expect(a[4]).toBeGreaterThan(a[6]);
  expect(b[6]).toBeGreaterThan(b[4]);
});
