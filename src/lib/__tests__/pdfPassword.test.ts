import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { PDFDocument } from "pdf-lib";
import { it, expect } from "vitest";

// Exercise the actual worker and WASM binary without depending on a browser
// or a prebuilt public/document-engines directory.
const loadEngine = createRequire(import.meta.url)("@neslinesli93/qpdf-wasm");
async function processPdf(bytes: Uint8Array, password: string, unlock: boolean) {
  let output: ArrayBuffer | null = null;
  const self = {
    Module: (options: object) => loadEngine({ ...options, locateFile: undefined }),
    postMessage(data: ArrayBuffer | null) { output = data; },
    onmessage: undefined as unknown as (event: object) => Promise<void>,
  };
  runInNewContext(readFileSync("public/pdf-password-worker.js", "utf8"),
    { self, crypto, Uint8Array, importScripts() {} });
  await self.onmessage({ data: { bytes, password, unlock } });
  return output as ArrayBuffer | null;
}

it("creates a protected PDF and requires its password to unlock a readable copy", async () => {
  const source = await PDFDocument.create();
  source.addPage([480, 640]);
  const bytes = await source.save();
  const encrypted = await processPdf(bytes, "sample-number-42", false);
  expect(encrypted).toBeInstanceOf(ArrayBuffer);
  await expect(PDFDocument.load(encrypted!)).rejects.toThrow(/encrypted/i);
  const locked = new Uint8Array(encrypted!);
  expect(await processPdf(locked, "incorrect", true)).toBeNull();
  const plain = await processPdf(locked, "sample-number-42", true);
  expect((await PDFDocument.load(plain!)).getPage(0).getSize()).toEqual({ width: 480, height: 640 });
});
