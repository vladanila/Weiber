import { type Step, type Workflow, operations, fileFamily, workflowError } from "./workflow";
import { allocateArchiveNames } from "./zipTools";

export type FileResult = { input: string; output: File; error?: never } | { input: string; error: string; output?: never };
export type Progress = { completed: number; total: number; label: string };

const stem = (name: string) => name.replace(/\.[^.]*$/, "").replace(/[\\/]/g, "_") || "result";
const pdf = (bytes: Uint8Array, name: string) => new File([bytes.slice()], name, { type: "application/pdf" });

async function transform(file: File, { action, options: o }: Step, signal: AbortSignal): Promise<File> {
  const base = stem(file.name);
  switch (action) {
    case "resize":
    case "imageMark":
    case "encode": {
      const { compressImageFile, resizeImageAsset, renderWatermarkedImage } = await import("./imageTools");
      const format = o.format === "WebP" ? "image/webp" : o.format === "JPEG" ? "image/jpeg" : "image/png";
      let result;
      if (action === "resize") {
        result = await resizeImageAsset(file, {
          targetWidth: +o.width, targetHeight: +o.height, fitWithin: true, allowUpscale: false, format, quality: 100,
        });
      } else if (action === "imageMark") {
        result = await renderWatermarkedImage(file, {
          text: o.watermark, opacity: +o.opacity, fontScale: 28, color: "#ffffff",
          mode: o.position === "Corner" ? "corner" : "tiled", format: "image/png", quality: 100,
        });
      } else {
        result = await compressImageFile(file, { format, quality: +o.quality, maxWidth: null });
      }
      if (result.actualMime !== format) throw new Error("This browser cannot export " + format + ".");
      const ext = format === "image/jpeg" ? "jpg" : format.split("/")[1];
      return new File([result.blob], base + "." + ext, { type: format });
    }
    case "rotate":
    case "stamp":
    case "pages":
    case "strip": {
      const tools = await import("./pdfTools");
      if (action === "rotate") return pdf(await tools.rotatePdfPages(file, Number(o.angle) as 90 | 180 | 270, "all"), file.name);
      if (action === "stamp") return pdf(await tools.watermarkPdfFile(file, {
        text: o.watermark, opacity: +o.opacity / 100, colorHex: "#606060", fontSize: 36, rotationDeg: 35,
      }), file.name);
      if (action === "pages") return pdf(await tools.addPageNumbersToPdf(file, {
        startNumber: +o.start, position: o.position === "Bottom right" ? "bottom-right" : "bottom-center",
        fontSize: 11, format: "number-only",
      }), file.name);
      return pdf(await tools.stripPdfMetadata(file), file.name);
    }
    case "pdfCompress": {
      const { compressPdfViaRaster } = await import("./pdfRasterTools");
      const result = await compressPdfViaRaster(new Uint8Array(await file.arrayBuffer()), {
        dpi: +o.dpi, jpegQuality: +o.quality, grayscale: o.color === "Grayscale",
        onProgress: () => signal.throwIfAborted(),
      });
      return pdf(result.bytes, file.name);
    }
    case "normalize":
    case "trim":
    case "speed":
    case "wav": {
      const audio = await import("./audioTools");
      const result = action === "trim" ? await audio.trimAudioFileToWav(file, {
        startSec: +o.start, endSec: +o.end, targetSampleRate: "source", fadeInSec: 0, fadeOutSec: 0, strictStart: true,
      }) : action === "speed" ? await audio.transformAudioSpeedReverse(file, { speed: +o.speed, reverse: false })
        : await audio.convertAudioFileToWav(file, {
          targetSampleRate: Number(o.rate) as 44100 | 48000 | 22050 | 16000,
          normalizePeak: action === "normalize", mono: o.mode === "Mono",
        });
      return new File([result.blob], base + ".wav", { type: "audio/wav" });
    }
    case "clean":
    case "csvJson": {
      const { processCsvPayload } = await import("./csvEngine");
      const data = processCsvPayload(await file.text(), {
        hasHeader: o.header === "Yes", skipEmptyRows: true, trimCells: action === "clean",
        preserveText: o.values !== "Infer types", delimiter: file.name.toLowerCase().endsWith(".tsv") ? "\t" : "auto",
      }, action === "csvJson");
      return action === "clean" ? new File([data.cleanedCsv], base + ".csv", { type: "text/csv" })
        : new File([data.jsonExport], base + ".json", { type: "application/json" });
    }
    case "format":
    case "validate": {
      const { parseJsonInput, formatJsonValue } = await import("./jsonTools");
      const parsed = parseJsonInput(await file.text(), false);
      if (!parsed.ok) throw new Error(parsed.error.message);
      if (action === "validate") return file;
      const text = formatJsonValue(parsed.value, {
        indent: o.spacing === "Tab" ? "tab" : o.spacing === "4 spaces" ? "4" : "2",
        sortKeys: o.order !== "Original", minify: o.spacing === "Minify", jsonLines: false,
      });
      return new File([text], base + ".json", { type: "application/json" });
    }
    case "spaces":
    case "letterCase": {
      const value = await file.text();
      const out = action === "spaces"
        ? o.trim === "Each line" ? value.split(/\r?\n/).map((line) => line.trim()).join("\n") : value.trim()
        : o.mode === "Uppercase" ? value.toUpperCase() : value.toLowerCase();
      return new File([out], base + ".txt", { type: "text/plain" });
    }
    case "merge": throw new Error("Merge must be first.");
  }
}

export async function runWorkflow(
  flow: Workflow, files: File[], signal: AbortSignal,
  update: (info: Progress) => void = () => {},
  publish: (item: FileResult) => void = () => {},
) {
  const error = workflowError(flow);
  if (error) throw new Error(error);
  if (!files.length) throw new Error("Choose at least one file.");
  const merge = flow.steps[0].action === "merge";
  const total = merge ? 1 : files.length;
  const results: FileResult[] = [];
  const names: string[] = [];

  // Only one file is being processed at a time. Keep originals untouched for re-runs.
  for (let index = 0; index < total; index++) {
    signal.throwIfAborted();
    let current = files[index];
    const input = merge ? files.length + " PDFs" : current.name;
    let phase = "Input";
    let result: FileResult;
    try {
      const group = merge ? files : [current];
      const invalid = group.find((f) => fileFamily(f) !== flow.family || !f.size);
      if (invalid) throw new Error(invalid.name + " is empty or has the wrong file type.");
      for (const [i, step] of flow.steps.entries()) {
        phase = operations[step.action].title;
        update({ completed: index, total, label: input + " · " + (i + 1) + "/" + flow.steps.length + " · " + phase });
        signal.throwIfAborted();
        if (step.action === "merge") {
          if (files.length < 2) throw new Error("Choose two or more PDFs to merge.");
          const { inspectFilesForWorkbench, assemblePdfDocument } = await import("./pdfTools");
          const { docs, pages } = await inspectFilesForWorkbench(files);
          signal.throwIfAborted();
          current = pdf(await assemblePdfDocument(new Map(docs.map((doc) => [doc.id, doc])), pages, {}), "merged.pdf");
        } else current = await transform(current, step, signal);
        signal.throwIfAborted();
      }
      const suffix = current.name.slice(current.name.lastIndexOf(".")).toLowerCase();
      const [name] = allocateArchiveNames([stem(current.name) + "-processed" + suffix], names);
      names.push(name);
      result = { input, output: new File([current], name, { type: current.type }) };
    } catch (err) {
      signal.throwIfAborted();
      result = { input, error: phase + " · " + (err instanceof Error ? err.message : "Could not process file.") };
    }
    results.push(result);
    publish(result);
    update({ completed: index + 1, total, label: input });
    if (index + 1 < total) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return results;
}
