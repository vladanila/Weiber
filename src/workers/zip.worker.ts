import { allocateArchiveNames } from "@/lib/zipTools";
import { strToU8, unzipSync, zipSync } from "fflate";

export interface ZipEntryItem {
  path: string;
  size: number;
  isDir: boolean;
  bytes: Uint8Array;
}

export type ZipWorkerRequest =
  | { action: "unpack"; buffer: ArrayBuffer }
  | {
      action: "pack";
      level: 0 | 6 | 9;
      entries: Array<{ path: string; bytes: Uint8Array }>;
    }
  | { action: "sample" };

export type ZipWorkerResponse =
  | { ok: true; action: "unpack"; entries: ZipEntryItem[]; totalBytes: number }
  | { ok: true; action: "pack" | "sample"; zipBytes: Uint8Array; entries: ZipEntryItem[] }
  | { ok: false; error: string };

function mapUnzipped(rawMap: Record<string, Uint8Array>): ZipEntryItem[] {
  return Object.entries(rawMap)
    .map(([path, bytes]) => ({
      path,
      size: bytes.byteLength,
      isDir: path.endsWith("/"),
      bytes,
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

self.onmessage = (event: MessageEvent<ZipWorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.action === "unpack") {
      const unzipped = unzipSync(new Uint8Array(msg.buffer));
      const entries = mapUnzipped(unzipped);
      const totalBytes = entries.reduce((sum, item) => sum + item.size, 0);
      const resp: ZipWorkerResponse = {
        ok: true,
        action: "unpack",
        entries,
        totalBytes,
      };
      self.postMessage(resp);
      return;
    }

    if (msg.action === "sample") {
      const files: Record<string, Uint8Array> = {
        "README.md": strToU8(
          "# Weiber Sample Archive\n\nUnpacked and packed inside a browser Web Worker via fflate.\n"
        ),
        "config/studio.json": strToU8(
          JSON.stringify({ studio: "Weiber", worker: "fflate", compression: 6 }, null, 2)
        ),
        "data/tools.csv": strToU8("tool,engine\nArchive Studio,fflate\nPDF Workbench,pdf-lib\n"),
      };
      const zipBytes = zipSync(files, { level: 6 });
      const entries = mapUnzipped(files);
      const resp: ZipWorkerResponse = {
        ok: true,
        action: "sample",
        zipBytes,
        entries,
      };
      self.postMessage(resp);
      return;
    }

    const fileMap: Record<string, Uint8Array> = Object.create(null);
    const paths = allocateArchiveNames(msg.entries.map((entry) => entry.path));
    for (const [i, entry] of msg.entries.entries()) {
      fileMap[paths[i]] = entry.bytes;
    }
    const zipBytes = zipSync(fileMap, { level: msg.level });
    const resp: ZipWorkerResponse = {
      ok: true,
      action: "pack",
      zipBytes,
      entries: mapUnzipped(fileMap),
    };
    self.postMessage(resp);
  } catch (err) {
    const errResp: ZipWorkerResponse = {
      ok: false,
      error: err instanceof Error ? err.message : "ZIP operation failed",
    };
    self.postMessage(errResp);
  }
};
