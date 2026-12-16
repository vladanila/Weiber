import { expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { unzipSync } from "fflate";
import { HANDOFF_TOOLS, getToolBySlug } from "@/data/catalog";
import { recordEdit, redoEdit, startHistory, undoEdit } from "@/lib/editHistory";
import { actions, buildWorkflow, compatible, families, familyKeys, fileFamily,
  makeStep, operations, outputKind, readWorkflow, workflowError } from "@/lib/workflow";
import { runWorkflow } from "@/lib/runWorkflow";
import { packFiles } from "@/lib/zipTools";
import { parseSettings, between } from "@/components/ToolSettings";

const signal = () => new AbortController().signal;
const file = (name: string, contents = " abc ") => new File([contents], name);

it("round-trips every starter and validates all tool destinations", () => {
  for (const kind of familyKeys) {
    const flow = buildWorkflow(kind);
    expect(readWorkflow(JSON.parse(JSON.stringify(flow)))).toEqual(flow);
    for (const slug of families[kind].targets) {
      expect(getToolBySlug(slug)).toBeDefined();
      expect(HANDOFF_TOOLS[kind]).toContain(slug);
    }
  }
  for (const action of actions) {
    expect(workflowError(buildWorkflow(operations[action].input, [action]))).toBeNull();
  }
});

it("rejects an incompatible order or broken preset", () => {
  expect(compatible(buildWorkflow("csv", ["format", "csvJson"]))).toBe(false);
  expect(compatible(buildWorkflow("pdf", ["pages", "merge"]))).toBe(false);
  expect(readWorkflow({ family: "audio", steps: [{ action: "constructor", options: {} }] })).toBeNull();
  expect(readWorkflow(buildWorkflow("pdf", []))).toBeNull();
  const tooMany = buildWorkflow("text", Array(13).fill("spaces"));
  expect(readWorkflow(tooMany)).toBeNull();
  const flow = buildWorkflow("image");
  for (const width of ["-50", "1.5", "NaN", "6145", "1e300", ""]) {
    flow.steps[0].options.width = width;
    expect(readWorkflow(flow)).toBeNull();
  }
  const trim = buildWorkflow("audio", ["trim"]);
  trim.steps[0].options.end = "0.01";
  expect(readWorkflow(trim)).toBeNull();
  expect(fileFamily(file("Example.PDF"))).toBe("pdf");
  expect(fileFamily(file("my.png.pdf.txt"))).toBe("text");
});

it("discards data outside preset fields and restricts setting ranges", () => {
  const flow = buildWorkflow("image");
  flow.steps[0].options.raw = "private";
  expect(readWorkflow({ ...flow, files: ["secret.txt"] })).toEqual(buildWorkflow("image"));
  const base = { quality: 80, format: "JPEG" };
  const rules = { quality: between(5, 100), format: ["JPEG", "WebP"] };
  expect(parseSettings(base, rules, { ...base, filename: "private" })).toEqual(base);
  expect(parseSettings(base, rules, { ...base, quality: 120 })).toBeNull();
  expect(parseSettings(base, rules, { ...base, quality: "80" })).toBeNull();
  expect(parseSettings(base, rules, { ...base, format: "bad" })).toBeNull();
});

it("undoes a grouped drag in one edit and branches after undo", () => {
  let history = startHistory(0);
  history = recordEdit(history, 1, "quality", 10);
  history = recordEdit(history, 2, "quality", 30);
  history = recordEdit(history, 3, "size", 60);
  history = undoEdit(history);
  expect(history.current).toBe(2);
  expect(undoEdit(history).current).toBe(0);
  expect(redoEdit(history).current).toBe(3);
  const branch = recordEdit(history, 4);
  expect(redoEdit(branch).current).toBe(4);
  expect(undoEdit(branch).current).toBe(2);
  for (let i = 5; i < 120; i++) history = recordEdit(history, i);
  expect(history.past.length).toBe(40);
});

it("converts every CSV row, formats JSON and validates without changing the source", async () => {
  const csv = "id,note\n" + Array.from({ length: 555 }, (_, i) => '00' + i + ',"Tokyo, JP"').join("\n");
  const source = file("table.csv", csv);
  const flow = buildWorkflow("csv");
  expect(outputKind(flow)).toBe("json");
  const [result] = await runWorkflow(flow, [source], signal());
  expect(result.output?.name).toBe("table-processed.json");
  const records = JSON.parse(await result.output!.text());
  expect(records.length).toBe(555);
  expect(records.at(-1)).toEqual({ id: "00554", note: "Tokyo, JP" });
  expect(await source.text()).toBe(csv);
});

it("supports TSV, sorted keys and literal special column names", async () => {
  const flow = buildWorkflow("csv", ["clean", "csvJson", "format"]);
  flow.steps[2].options.order = "Sort A–Z";
  const [result] = await runWorkflow(flow, [file("raw.tsv", "z\t__proto__\ta\n  12 \tkeep\thit")], signal());
  expect(JSON.parse(await result.output!.text())).toEqual([{ z: "12", ["__proto__"]: "keep", a: "hit" }]);
});

it("keeps successes after an error with unique names in the ZIP", async () => {
  const input = [file("x.json", "[0]"), file("bad.json", "{]"), file("X.JSON", "[1]"), file("empty.json", "")];
  const progress: number[] = [];
  const results = await runWorkflow(buildWorkflow("json"), input, signal(), (p) => progress.push(p.completed));
  expect(progress.at(-1)).toBe(4);
  expect(results[1].error).toMatch(/Format JSON/);
  expect(results[3].error).toMatch(/empty/);
  const outputs = results.flatMap((r) => r.output ? [{ name: r.output.name, blob: r.output }] : []);
  const archive = await packFiles(outputs);
  const zip = unzipSync(new Uint8Array(await archive.blob.arrayBuffer()));
  expect(Object.keys(zip)).toEqual(["x-processed.json", "X-processed-2.json"]);
  expect(JSON.parse(new TextDecoder().decode(zip["X-processed-2.json"]))).toEqual([1]);
});

it("processes a text chain and stops before the next file on cancellation", async () => {
  const abort = new AbortController();
  const completed: File[] = [];
  await expect(runWorkflow(buildWorkflow("text"), [file("1.txt"), file("2.txt")],
    abort.signal, undefined, (item) => { completed.push(item.output!); abort.abort(); }
  )).rejects.toMatchObject({ name: "AbortError" });
  expect(completed.length).toBe(1);
  expect(await completed[0].text()).toBe("ABC");
  await expect(runWorkflow(buildWorkflow("text"), [], signal())).rejects.toThrow(/at least/);
  const bad = { family: "csv" as const, steps: [makeStep("encode")] };
  await expect(runWorkflow(bad, [file("1.csv")], signal())).rejects.toThrow(/order/);
});

async function documentFile(width: number) {
  const doc = await PDFDocument.create();
  doc.addPage([width, 420]);
  doc.setTitle("Original");
  return new File([(await doc.save()).slice()], width + ".pdf", { type: "application/pdf" });
}

it("merges PDFs in queue order, rotates, stamps, numbers and removes metadata", async () => {
  const inputs = await Promise.all([documentFile(310), documentFile(280)]);
  const flow = buildWorkflow("pdf", ["merge", "rotate", "stamp", "pages", "strip"]);
  const results = await runWorkflow(flow, inputs, signal());
  expect(results).toHaveLength(1);
  expect(results[0].error).toBeUndefined();
  const doc = await PDFDocument.load(await results[0].output!.arrayBuffer(), { updateMetadata: false });
  expect(doc.getPages().map((page) => page.getWidth())).toEqual([310, 280]);
  expect(doc.getPages().every((page) => page.getRotation().angle === 90)).toBe(true);
  expect(doc.getTitle()).toBeUndefined();
  const [bad] = await runWorkflow(flow, inputs.slice(0, 1), signal());
  expect(bad.error).toMatch(/two or more/);
});

it("keeps batch PDFs separate unless merge is selected", async () => {
  const input = [file("broken.pdf"), await documentFile(400)];
  const results = await runWorkflow(buildWorkflow("pdf", ["rotate", "pages"]), input, signal());
  expect(results[0].error).toMatch(/Rotate/);
  expect(results[1].output?.type).toBe("application/pdf");
  const original = await PDFDocument.load(await input[1].arrayBuffer());
  expect(original.getPages()[0].getRotation().angle).toBe(0);
});
