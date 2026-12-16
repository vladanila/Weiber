import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName } from "pdf-lib";
import { analyzeJson } from "@/lib/jsonTools";
import { processCsvPayload } from "@/lib/csvEngine";
import { parsePageRange } from "@/lib/pdfRasterTools";
import { addPageNumbersToPdf, watermarkPdfFile, readPdfMetadata, rotatePdfPages, stripPdfMetadata, updatePdfMetadata } from "@/lib/pdfTools";
import { computeTextDiff } from "@/lib/diffEngine";
import { convertIntegerBase } from "@/lib/utilityTools";

const options = { delimiter: "auto", hasHeader: true, trimCells: true, skipEmptyRows: true } as const;

it("analyzes large JSON and recognizes invalid JSON Lines", () => {
  const request = { rawText: JSON.stringify(Array(5000).fill({ b: 1, a: 2 })), jsonLines: false, sortKeys: true };
  expect(analyzeJson(request).metrics?.objects).toBe(5000);
  expect(analyzeJson({ ...request, rawText: "{}\\ninvalid", jsonLines: true }).parsed.ok).toBe(false);
});

describe("CSV Studio", () => {
  it("bounds the JSON preview without shortening the file", () => {
    const csv = "id,label\n" + Array.from({ length: 501 }, (_, i) => i + ",row" + i).join("\n");
    const result = processCsvPayload(csv, options);
    expect(JSON.parse(result.jsonPreview)).toHaveLength(500);
    const rows = JSON.parse(result.jsonExport);
    expect(rows).toHaveLength(501);
    expect(rows[500]).toEqual({ id: 500, label: "row500" });
  });

  it("keeps numeric identifiers, precise decimals and ambiguous numbers as strings", () => {
    const result = processCsvPayload("id,code,rate,qty,ok\n9007199254740993,00123,1.0000000000000001,42,true", options);
    expect(JSON.parse(result.jsonPreview)[0]).toEqual({
      id: "9007199254740993", code: "00123", rate: "1.0000000000000001", qty: 42, ok: true,
    });
  });

  it("keeps all columns including duplicate, generated and special keys", () => {
    const r = processCsvPayload("name,name,name_2,,column_4,__proto__\nRed,Blue,Green,Black,White,Yellow", options);
    expect(new Set(r.headers).size).toBe(6);
    expect(Object.values(JSON.parse(r.jsonPreview)[0])).toEqual(r.rows[0]);
    expect(r.headers[2]).toBe("name_2");
  });

  it("can keep all cell values as text", () => {
    const r = processCsvPayload("n,bool\n123,true", { ...options, preserveText: true });
    expect(JSON.parse(r.jsonPreview)[0]).toEqual({ n: "123", bool: "true" });
  });

  it("reads a BOM, escaped quotes, newlines and empty cells", () => {
    const r = processCsvPayload('\ufefflabel;note;extra\r\n"say ""hi""";"a\nb";', options);
    expect(r.rows).toEqual([['say "hi"', "a\nb", ""]]);
  });

  it.each(['"unfinished\nnext,row', '"closed"garbage,b', 'ab"cd,ef'])("reports invalid quoting in %s", (row) => {
    expect(() => processCsvPayload("x,y\n" + row, options)).toThrow(/quot/i);
  });
});

async function pdfFixture() {
  const doc = await PDFDocument.create({ updateMetadata: false });
  const first = doc.addPage([100, 200]);
  doc.addPage([150, 200]);
  doc.addPage([200, 200]);
  const dict = doc.context.obj({ Test: true });
  dict.set(PDFName.of("Private"), doc.context.register(PDFName.of("CustomTag")));
  doc.context.trailerInfo.Info = doc.context.register(dict);
  doc.setAuthor("Example");
  doc.setProducer("Original producer");
  doc.setModificationDate(new Date("2020-01-05T10:00:00Z"));
  for (const parent of [doc.catalog, first.node]) {
    const stream = doc.context.stream("<xmp>TestXmpAuthor</xmp>", { Type: "Metadata", Subtype: "XML" });
    parent.set(PDFName.of("Metadata"), doc.context.register(stream));
  }
  const bytes = await doc.save();
  return { bytes, file: new File([new Uint8Array(bytes)], "fixture.pdf", { type: "application/pdf" }) };
}

describe("PDF metadata", () => {
  it("keeps removed metadata absent through a sequence of local edits", async () => {
    const { file } = await pdfFixture();
    const pdf = (bytes: Uint8Array) => new File([new Uint8Array(bytes)], "edited.pdf", { type: "application/pdf" });
    const clean = pdf(await stripPdfMetadata(file));
    const rotated = pdf(await rotatePdfPages(clean, 90, [2]));
    const stamped = pdf(await watermarkPdfFile(rotated, {
      text: "Review", fontSize: 12, opacity: 0.2, rotationDeg: 30, colorHex: "#112233",
    }));
    const numbered = pdf(await addPageNumbersToPdf(stamped, {
      position: "bottom-center", startNumber: 1, format: "number-only", fontSize: 10,
    }));
    for (const output of [rotated, stamped, numbered]) {
      const doc = await PDFDocument.load(await output.arrayBuffer(), { updateMetadata: false });
      expect(doc.context.trailerInfo.Info).toBeUndefined();
      expect(doc.catalog.get(PDFName.of("Metadata"))).toBeUndefined();
      expect(doc.getPages().map((page) => page.getRotation().angle)).toEqual([0, 90, 0]);
    }
  });

  it("preserves original metadata on a normal rotation", async () => {
    const { file } = await pdfFixture();
    expect(await readPdfMetadata(await rotatePdfPages(file, 90, "all"))).toMatchObject({
      producer: "Original producer", modificationDate: "2020-01-05T10:00:00.000Z",
    });
  });
  it("reports the producer and timestamp unchanged", async () => {
    const { bytes } = await pdfFixture();
    expect(await readPdfMetadata(bytes)).toMatchObject({
      producer: "Original producer", modificationDate: "2020-01-05T10:00:00.000Z",
    });
  });

  it.each(["editor", "remover"])("removes document info and XMP in the %s", async (mode) => {
    const { file, bytes } = await pdfFixture();
    const result = mode === "editor" ? await updatePdfMetadata(bytes, {}, true) : await stripPdfMetadata(file);
    const doc = await PDFDocument.load(result, { updateMetadata: false });
    expect(doc.context.trailerInfo.Info).toBeUndefined();
    expect(doc.catalog.has(PDFName.of("Metadata"))).toBe(false);
    expect(doc.getPage(0).node.has(PDFName.of("Metadata"))).toBe(false);
    expect(Buffer.from(result).includes("TestXmpAuthor")).toBe(false);
    expect(doc.context.enumerateIndirectObjects().some(([, obj]) => obj.toString().includes("CustomTag"))).toBe(false);
    expect(doc.getPages().map((page) => page.getWidth())).toEqual([100, 150, 200]);
  });

  it("keeps editing distinct from removal", async () => {
    const { bytes } = await pdfFixture();
    const out = await updatePdfMetadata(bytes, { title: "Edited", author: "Test" });
    expect(await readPdfMetadata(out)).toMatchObject({ title: "Edited", author: "Test" });
  });
});

describe("PDF selection", () => {
  it("preserves explicit order, deduplicates and handles long documents", () => {
    expect(parsePageRange("3-1,2, 1000", 1000)).toEqual([3, 2, 1, 1000]);
  });
  it.each(["foo", "0", "-1", "4", "1,4", "2-6", "1,,3", "1.2", "1e0", "2,"])(
    "rejects %s on a three-page document", (value) => {
      expect(() => parsePageRange(value, 3)).toThrow();
    }
  );
  it("rotates only selected pages and rejects empty or invalid selections", async () => {
    const { file } = await pdfFixture();
    const result = await PDFDocument.load(await rotatePdfPages(file, 90, [2]));
    expect(result.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90, 0]);
    await expect(rotatePdfPages(file, 90, [4])).rejects.toThrow();
    await expect(rotatePdfPages(file, 90, [])).rejects.toThrow();
  });
});

it("aligns a large comparison after a single insertion", () => {
  const left = Array.from({ length: 2100 }, (_, i) => String(i)).join("\n");
  const result = computeTextDiff(left, "new\n" + left, {
    ignoreCase: false, ignoreWhitespace: false, normalizeJson: false,
  });
  expect(result.stats).toEqual({ added: 1, removed: 0, unchanged: 2100 });
  expect(result.lines.at(-1)).toMatchObject({ leftNumber: 2100, rightNumber: 2101 });
});

it("keeps both input sequences intact even when using bounded alignment", () => {
  const left = Array.from({ length: 2200 }, (_, idx) => String(idx));
  const right = ["start", ...left.slice(0, 500), ...left.slice(501), "end"];
  const result = computeTextDiff(left.join("\n"), right.join("\n"), {
    ignoreCase: false, ignoreWhitespace: false, normalizeJson: false,
  });
  expect(result.approximate).toBe(true);
  expect(result.lines.filter((l) => l.kind !== "add").map((l) => l.text)).toEqual(left);
  expect(result.lines.filter((l) => l.kind !== "remove").map((l) => l.text)).toEqual(right);
  expect(result.stats).toEqual({ added: 2, removed: 1, unchanged: 2199 });
});

it("recognizes a prefix only for its selected base", () => {
  expect(convertIntegerBase("0BAD", 16).dec).toBe("2989");
  expect(convertIntegerBase("0B", 16).dec).toBe("11");
  expect(convertIntegerBase("0b101", 2).dec).toBe("5");
  expect(convertIntegerBase("0o10", 8).dec).toBe("8");
  expect(convertIntegerBase("0xFF", 16).dec).toBe("255");
  expect(convertIntegerBase("0x10", 10).valid).toBe(false);
});
