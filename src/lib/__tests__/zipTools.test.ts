import { expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { allocateArchiveNames, packFiles } from "@/lib/zipTools";

it("keeps each batch item and protects names already ending in a suffix", async () => {
  const names = ["photo.webp", "photo.webp", "photo-2.webp", "PHOTO.webp", ".config", ".config"];
  const files = names.map((name, i) => ({ name, blob: new Blob([String(i)]) }));
  const zip = await packFiles(files);
  const contents = unzipSync(new Uint8Array(await zip.blob.arrayBuffer()));
  expect(zip.count).toBe(6);
  expect(Object.keys(contents)).toEqual(["photo.webp", "photo-3.webp", "photo-2.webp", "PHOTO-4.webp", ".config", ".config-2"]);
  expect(Object.values(contents).map((v) => strFromU8(v))).toEqual(["0", "1", "2", "3", "4", "5"]);
});

it("respects folders, existing files and extensionless names", () => {
  expect(allocateArchiveNames(["a.b/x", "a.b/x", "c/x"], ["a.b/x"])).toEqual(["a.b/x-2", "a.b/x-3", "c/x"]);
});

it("keeps archive packing errors visible", async () => {
  await expect(packFiles([])).rejects.toThrow("No files");
});
