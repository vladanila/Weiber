import type { PDFDocumentProxy } from "pdfjs-dist";
import { renderSinglePdfPageCanvas, resolvePageSelection, withPdfJsDocument } from "./pdfRasterTools";

const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
const assets = base + "/document-engines/";
type Progress = (message: string) => void;

export function selectPages(range: string, total: number) {
  const result = resolvePageSelection(range.trim() || null, total);
  if (result.error) throw new Error(result.error);
  return result.pages;
}

export async function readScan(file: File, range: string, progress: Progress, signal: AbortSignal) {
  const { createWorker, OEM } = await import("tesseract.js");
  progress("Starting English OCR…");
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: assets + "worker.min.js", workerBlobURL: false,
    langPath: assets.slice(0, -1), corePath: assets + "tesseract-core-lstm.wasm.js",
    cacheMethod: "none", errorHandler: () => {},
  });
  const output: string[] = [];
  try {
    signal.throwIfAborted();
    if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
      await withPdfJsDocument(new Uint8Array(await file.arrayBuffer()), async (doc: PDFDocumentProxy) => {
        const pages = selectPages(range, doc.numPages);
        for (const [index, page] of pages.entries()) {
          signal.throwIfAborted();
          progress("Reading page " + page + " · " + (index + 1) + " of " + pages.length);
          const { canvas } = await renderSinglePdfPageCanvas(doc, page, 180);
          try {
            const result = await worker.recognize(canvas);
            output.push(result.data.text.trim());
          } finally { canvas.width = 0; }
        }
      });
    } else {
      progress("Reading image…");
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      try {
        const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        output.push((await worker.recognize(canvas)).data.text.trim());
      } finally { bitmap.close(); canvas.width = 0; }
    }
  } finally { await worker.terminate(); }
  if (!output.some(Boolean)) throw new Error("No printed English text found. Try a clearer scan.");
  return output.join("\n\n");
}

export function passwordCopy(bytes: ArrayBuffer, password: string, unlock: boolean, signal: AbortSignal) {
  if (!password || password.includes("\0")) throw new Error("Enter a valid password.");
  if (!unlock && new TextEncoder().encode(password).length > 127) throw new Error("Choose a password of at most 127 UTF-8 bytes.");
  signal.throwIfAborted();
  return new Promise<Blob>((resolve, reject) => {
    const worker = new Worker(base + "/pdf-password-worker.js");
    function end() {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    }
    function cancel() { end(); reject(new Error("Cancelled.")); }
    signal.addEventListener("abort", cancel, { once: true });
    worker.onerror = () => { end(); reject(new Error("The PDF engine could not start.")); };
    worker.onmessage = ({ data }) => {
      end();
      if (!(data instanceof ArrayBuffer) || !data.byteLength) {
        reject(new Error(unlock ? "Check the password and PDF, then try again." : "Choose a readable, unlocked PDF."));
      } else resolve(new Blob([data], { type: "application/pdf" }));
    };
    worker.postMessage({ bytes, password, unlock }, [bytes]);
  });
}

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error("Cannot encode the image."));
  }, "image/png"));
}

interface Picture {
  width: number; height: number; bitmap?: ImageBitmap; data?: Uint8Array | Uint8ClampedArray; kind?: number;
}

async function pictureToPng(picture: Picture) {
  const { width, height, bitmap, data, kind } = picture;
  if (!width || !height || width * height > 24000000) throw new Error("An embedded picture exceeds 24 megapixels.");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  try {
    if (bitmap) ctx.drawImage(bitmap, 0, 0);
    else if (data) {
      const pixels = ctx.createImageData(width, height);
      if (kind === 3) pixels.data.set(data);
      else for (let i = 0; i < width * height; i++) {
        const x = i % width, row = Math.floor(i / width);
        const bit = data[row * Math.ceil(width / 8) + (x >> 3)] & (128 >> (x % 8));
        for (let c = 0; c < 3; c++) pixels.data[i * 4 + c] = kind === 1 ? (bit ? 255 : 0) : data[i * 3 + c];
        pixels.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
    } else throw new Error("An embedded picture could not be decoded.");
    return await png(canvas);
  } finally { canvas.width = 0; }
}

export type Extracted = { name: string; blob: Blob };
export async function extractPictures(input: Uint8Array, range: string, progress: Progress, signal: AbortSignal) {
  const { OPS } = await import("pdfjs-dist");
  return withPdfJsDocument(input, async (doc: PDFDocumentProxy) => {
    const files: Extracted[] = [];
    let size = 0;
    for (const n of selectPages(range, doc.numPages)) {
      signal.throwIfAborted();
      progress("Looking for pictures on page " + n);
      const page = await doc.getPage(n);
      const seen = new Set<string>();
      try {
        const ops = await page.getOperatorList();
        for (let i = 0; i < ops.fnArray.length; i++) {
          const op = ops.fnArray[i];
          const arg = ops.argsArray[i]?.[0];
          let image: Picture | null;
          if (op === OPS.paintInlineImageXObject || op === OPS.paintInlineImageXObjectGroup) image = arg;
          else if (op === OPS.paintImageXObject || op === OPS.paintImageXObjectRepeat) {
            if (typeof arg !== "string" || seen.has(arg)) continue;
            seen.add(arg);
            const objects = arg.startsWith("g_") ? page.commonObjs : page.objs;
            image = await new Promise<Picture | null>(resolve => objects.get(arg, resolve));
          } else continue;
          if (!image) continue;
          signal.throwIfAborted();
          const blob = await pictureToPng(image);
          size += blob.size;
          if (size > 128 * 1024 * 1024 || files.length >= 300) throw new Error("Too many images. Choose a smaller page range.");
          files.push({ name: "page-" + n + "-image-" + (files.length + 1) + ".png", blob });
        }
      } finally { page.cleanup(); }
    }
    if (!files.length) throw new Error("No embedded raster pictures found. Use PDF to Images to render entire pages.");
    return files;
  });
}

export function highlightChanges(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) < 25) continue;
    changed++;
    a[i] = 210; a[i + 1] = 30; a[i + 2] = 75;
    b[i] = 10; b[i + 1] = 99; b[i + 2] = 225;
  }
  return changed;
}

export async function comparePages(first: File, second: File, pageNumber: number) {
  const render = async (file: File) => withPdfJsDocument(new Uint8Array(await file.arrayBuffer()), async (doc: PDFDocumentProxy) => {
    const canvas = pageNumber <= doc.numPages ? (await renderSinglePdfPageCanvas(doc, pageNumber, 120)).canvas : null;
    return { canvas, count: doc.numPages };
  });
  const a = await render(first), b = await render(second);
  const total = Math.max(a.count, b.count);
  if (pageNumber < 1 || pageNumber > total) throw new Error("Choose a page between 1 and " + total);
  const width = Math.max(a.canvas?.width ?? 0, b.canvas?.width ?? 0);
  const height = Math.max(a.canvas?.height ?? 0, b.canvas?.height ?? 0);
  const scale = Math.min(1, 1900 / Math.max(width, height));
  const sides = [a, b].map(({ canvas }) => {
    const sheet = document.createElement("canvas");
    sheet.width = Math.max(1, Math.round(width * scale));
    sheet.height = Math.max(1, Math.round(height * scale));
    const ctx = sheet.getContext("2d")!;
    ctx.fillStyle = "#e8eaef";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    if (canvas) ctx.drawImage(canvas, 0, 0, canvas.width * scale, canvas.height * scale);
    return { sheet, ctx, pixels: ctx.getImageData(0, 0, sheet.width, sheet.height) };
  });
  const original = await Promise.all(sides.map(side => png(side.sheet)));
  const changed = highlightChanges(sides[0].pixels.data, sides[1].pixels.data);
  const marked = await Promise.all(sides.map(({ sheet, ctx, pixels }) => {
    ctx.putImageData(pixels, 0, 0);
    return png(sheet);
  }));
  return { original, marked, changed, total, counts: [a.count, b.count], pageNumber };
}
