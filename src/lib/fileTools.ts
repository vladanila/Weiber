import { computeRawDigests, formatDigestBuffer } from "@/lib/cryptoTools";

export interface BatchRenameRules {
  findText: string;
  replaceText: string;
  useRegex: boolean;
  prefix: string;
  suffix: string;
  caseMode: "keep" | "lower" | "upper" | "kebab" | "snake";
  addNumbering: boolean;
  startIndex: number;
  padDigits: number;
}

export interface RenamedFilePreview {
  id: string;
  file: File;
  originalName: string;
  nextName: string;
  collision: boolean;
}

function splitNameAndExt(filename: string): { stem: string; ext: string } {
  const dot = filename.lastIndexOf(".");
  if (dot <= 0) return { stem: filename, ext: "" };
  return {
    stem: filename.slice(0, dot),
    ext: filename.slice(dot),
  };
}

function transformCase(stem: string, mode: BatchRenameRules["caseMode"]): string {
  switch (mode) {
    case "lower":
      return stem.toLowerCase();
    case "upper":
      return stem.toUpperCase();
    case "kebab":
      return stem
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();
    case "snake":
      return stem
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .toLowerCase();
    default:
      return stem;
  }
}

export function applyBatchRenameRules(
  files: File[],
  rules: BatchRenameRules
): RenamedFilePreview[] {
  const counts = new Map<string, number>();

  const preliminary = files.map((file, idx) => {
    const { stem: origStem, ext } = splitNameAndExt(file.name);
    let stem = origStem;

    if (rules.findText) {
      if (rules.useRegex) {
        try {
          const rx = new RegExp(rules.findText, "g");
          stem = stem.replace(rx, rules.replaceText);
        } catch {
          // Invalid regex leaves stem untouched while typing
        }
      } else {
        stem = stem.split(rules.findText).join(rules.replaceText);
      }
    }

    stem = transformCase(stem, rules.caseMode);
    const numStr = rules.addNumbering
      ? `${String(rules.startIndex + idx).padStart(Math.max(1, rules.padDigits), "0")}-`
      : "";
    const nextName = `${rules.prefix}${numStr}${stem || "file"}${rules.suffix}${ext}`;
    counts.set(nextName, (counts.get(nextName) ?? 0) + 1);

    return {
      id: `${idx}-${file.name}`,
      file,
      originalName: file.name,
      nextName,
    };
  });

  return preliminary.map((item) => ({
    ...item,
    collision: (counts.get(item.nextName) ?? 0) > 1,
  }));
}

export function generateSampleRenameFiles(): File[] {
  return [
    new File(["Hero Banner v1"], "Hero Banner Final (1).txt", { type: "text/plain" }),
    new File(["Quarterly Metrics CSV\ncolA,colB\n1,2"], "Quarterly Metrics 2026.csv", { type: "text/csv" }),
    new File(["# Release Notes\nLocal test note."], "Draft Release Note.md", { type: "text/markdown" }),
    new File(['{"app":"weiber","local":true}'], "Config Backup OLD.json", { type: "application/json" }),
  ];
}

export interface DuplicateGroup {
  sha256: string;
  size: number;
  files: File[];
}

export interface FolderExtensionBucket {
  ext: string;
  count: number;
  totalBytes: number;
}

export interface FileCollectionAnalysis {
  totalFiles: number;
  totalBytes: number;
  hashedItems: Array<{ file: File; relPath: string; sha256: string }>;
  duplicateGroups: DuplicateGroup[];
  uniqueFiles: File[];
  wastedBytes: number;
  extensionBuckets: FolderExtensionBucket[];
}

export async function analyzeFileCollection(
  files: File[]
): Promise<FileCollectionAnalysis> {
  const hashedItems: FileCollectionAnalysis["hashedItems"] = [];
  const byHash = new Map<string, File[]>();
  const extMap = new Map<string, { count: number; totalBytes: number }>();

  let totalBytes = 0;
  for (const file of files) {
    totalBytes += file.size;
    const relPath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    const buf = await file.arrayBuffer();
    const digests = await computeRawDigests(buf);
    const sha256 = formatDigestBuffer(digests["SHA-256"], "hex-lower");

    hashedItems.push({ file, relPath, sha256 });
    const list = byHash.get(sha256) ?? [];
    list.push(file);
    byHash.set(sha256, list);

    const ext = file.name.includes(".")
      ? `.${file.name.split(".").pop()!.toLowerCase()}`
      : "(no ext)";
    const prev = extMap.get(ext) ?? { count: 0, totalBytes: 0 };
    extMap.set(ext, {
      count: prev.count + 1,
      totalBytes: prev.totalBytes + file.size,
    });
  }

  const duplicateGroups: DuplicateGroup[] = [];
  const uniqueFiles: File[] = [];
  let wastedBytes = 0;

  for (const [sha256, group] of byHash.entries()) {
    uniqueFiles.push(group[0]);
    if (group.length > 1) {
      const size = group[0].size;
      wastedBytes += size * (group.length - 1);
      duplicateGroups.push({ sha256, size, files: group });
    }
  }

  duplicateGroups.sort((a, b) => b.size * b.files.length - a.size * a.files.length);

  const extensionBuckets: FolderExtensionBucket[] = Array.from(extMap.entries())
    .map(([ext, stats]) => ({ ext, ...stats }))
    .sort((a, b) => b.totalBytes - a.totalBytes);

  return {
    totalFiles: files.length,
    totalBytes,
    hashedItems,
    duplicateGroups,
    uniqueFiles,
    wastedBytes,
    extensionBuckets,
  };
}

export function generateSampleCollectionFiles(): File[] {
  const reportContent = "Weiber Studio Offline Report — Content Identical Sample\n".repeat(40);
  const logoSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#0f766e"/></svg>'.repeat(10);
  const datasetCsv = "id,category,status\n1,pdf,ready\n2,images,ready\n3,files,ready\n".repeat(30);
  const notesJson = JSON.stringify({ project: "weiber", offline: true, localOnly: true }, null, 2).repeat(12);

  return [
    new File([reportContent], "annual-report.txt", { type: "text/plain" }),
    new File([reportContent], "annual-report-copy.txt", { type: "text/plain" }),
    new File([logoSvg], "brand-mark.svg", { type: "image/svg+xml" }),
    new File([logoSvg], "brand-mark-final.svg", { type: "image/svg+xml" }),
    new File([datasetCsv], "catalog-export.csv", { type: "text/csv" }),
    new File([notesJson], "manifest-local.json", { type: "application/json" }),
  ];
}

export interface FileComparisonReport {
  identical: boolean;
  sizeA: number;
  sizeB: number;
  shaA: string;
  shaB: string;
  firstDiffOffset: number | null;
  byteHexA: string | null;
  byteHexB: string | null;
  matchingBytesPrefix: number;
}

export async function compareBinaryFiles(
  fileA: File,
  fileB: File
): Promise<FileComparisonReport> {
  const [bufA, bufB] = await Promise.all([
    fileA.arrayBuffer(),
    fileB.arrayBuffer(),
  ]);
  const [digA, digB] = await Promise.all([
    computeRawDigests(bufA),
    computeRawDigests(bufB),
  ]);
  const shaA = formatDigestBuffer(digA["SHA-256"], "hex-lower");
  const shaB = formatDigestBuffer(digB["SHA-256"], "hex-lower");

  const viewA = new Uint8Array(bufA);
  const viewB = new Uint8Array(bufB);
  const minLen = Math.min(viewA.length, viewB.length);

  let diffAt: number | null = null;
  for (let i = 0; i < minLen; i++) {
    if (viewA[i] !== viewB[i]) {
      diffAt = i;
      break;
    }
  }
  if (diffAt === null && viewA.length !== viewB.length) {
    diffAt = minLen;
  }

  return {
    identical: shaA === shaB && viewA.length === viewB.length,
    sizeA: viewA.length,
    sizeB: viewB.length,
    shaA,
    shaB,
    firstDiffOffset: diffAt,
    byteHexA:
      diffAt !== null && diffAt < viewA.length
        ? `0x${viewA[diffAt].toString(16).padStart(2, "0").toUpperCase()}`
        : null,
    byteHexB:
      diffAt !== null && diffAt < viewB.length
        ? `0x${viewB[diffAt].toString(16).padStart(2, "0").toUpperCase()}`
        : null,
    matchingBytesPrefix: diffAt === null ? minLen : diffAt,
  };
}
