"use client";

import { allocateArchiveNames } from "@/lib/zipTools";

import {
  AlertCircle,
  Download,
  FileText,
  FileUp,
  FolderArchive,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob, useWorkerTask } from "@/lib/browser";
import type {
  ZipEntryItem,
  ZipWorkerRequest,
  ZipWorkerResponse,
} from "@/workers/zip.worker";
import type { ToolComponentProps } from "@/tools/types";

function isPreviewableText(path: string, bytes: Uint8Array): boolean {
  if (bytes.byteLength > 256 * 1024) return false;
  if (/\.(txt|md|json|csv|tsv|yaml|yml|xml|svg|html|css|js|ts|tsx|py|log)$/i.test(path)) {
    return true;
  }
  const sample = bytes.subarray(0, Math.min(256, bytes.byteLength));
  for (let i = 0; i < sample.length; i++) {
    if (sample[i] === 0) return false;
  }
  return sample.length > 0;
}

export default function ArchiveStudio({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [entries, setEntries] = useState<ZipEntryItem[]>([]);
  const [archiveName, setArchiveName] = useState("weiber-archive.zip");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [compressionLevel, setCompressionLevel] = useState<0 | 6 | 9>(6);
  const [isDragging, setIsDragging] = useState(false);

  const zipRef = useRef<HTMLInputElement | null>(null);
  const packRef = useRef<HTMLInputElement | null>(null);
  const handoffLoadedRef = useRef<string | null>(null);

  const createZipWorker = useCallback(
    () =>
      new Worker(new URL("../../workers/zip.worker.ts", import.meta.url)),
    []
  );
  const { status, error, durationMs, run, cancel } = useWorkerTask<
    ZipWorkerRequest,
    ZipWorkerResponse
  >(createZipWorker);

  useEffect(() => cancel, [cancel]);

  const unpackZipFile = useCallback(
    async (file: File) => {
      onRecordFile(file, tool.slug);
      setArchiveName(file.name);
      const buffer = await file.arrayBuffer();
      const resp = await run({ action: "unpack", buffer });
      if (!resp.ok) {
        notify(resp.error, "warn");
        return;
      }
      if (resp.action === "unpack") {
        setEntries(resp.entries);
        const firstFile = resp.entries.find((e) => !e.isDir);
        setSelectedPath(firstFile?.path ?? null);
        notify(`Unpacked ${resp.entries.length} entries locally`, "success");
      }
    },
    [notify, onRecordFile, run, tool.slug]
  );

  const addFilesToArchive = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const added: ZipEntryItem[] = [];
      for (const f of files) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        added.push({
          path: f.name,
          size: bytes.byteLength,
          isDir: false,
          bytes,
        });
      }
      setEntries((prev) => {
        const names = allocateArchiveNames(added.map((item) => item.path), prev.map((item) => item.path));
        return [...prev, ...added.map((item, i) => ({ ...item, path: names[i] }))]
          .sort((a, b) => a.path.localeCompare(b.path));
      });
      setSelectedPath(added[0].path);
      notify(`Staged ${added.length} file(s) in archive`, "success");
    },
    [notify]
  );

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    if (handoffLoadedRef.current === stagedInput.id) return;
    const file = stagedInput.file;
    const isZip =
      file.name.toLowerCase().endsWith(".zip") ||
      file.type === "application/zip" ||
      file.type === "application/x-zip-compressed";

    const timer = window.setTimeout(() => {
      handoffLoadedRef.current = stagedInput.id;
      onClearStagedInput();
      if (isZip) {
        void unpackZipFile(file);
      } else {
        void addFilesToArchive([file]);
      }
    }, 20);
    return () => window.clearTimeout(timer);
  }, [addFilesToArchive, onClearStagedInput, stagedInput, unpackZipFile]);

  const handleGenerateSample = async () => {
    const resp = await run({ action: "sample" });
    if (!resp.ok) {
      notify(resp.error, "warn");
      return;
    }
    if (resp.action === "sample") {
      setArchiveName("weiber-sample.zip");
      setEntries(resp.entries);
      setSelectedPath(resp.entries[0]?.path ?? null);
      notify("Generated sample ZIP archive in Web Worker", "info");
    }
  };

  const handlePackDownload = async () => {
    const fileEntries = entries.filter((e) => !e.isDir);
    if (fileEntries.length === 0) {
      notify("Add at least one file before packing", "warn");
      return;
    }
    const resp = await run({
      action: "pack",
      level: compressionLevel,
      entries: fileEntries.map((e) => ({ path: e.path, bytes: e.bytes })),
    });
    if (!resp.ok) {
      notify(resp.error, "warn");
      return;
    }
    if (resp.action === "pack") {
      const outName = archiveName.toLowerCase().endsWith(".zip")
        ? archiveName
        : `${archiveName}.zip`;
      downloadBlob(
        new Blob([resp.zipBytes.slice()], { type: "application/zip" }),
        outName
      );
      notify(`Exported ${outName} (${formatBytes(resp.zipBytes.byteLength)})`, "success");
    }
  };

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => !q || e.path.toLowerCase().includes(q));
  }, [entries, query]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.path === selectedPath) ?? null,
    [entries, selectedPath]
  );

  const selectedPreviewText = useMemo(() => {
    if (!selectedEntry || selectedEntry.isDir) return null;
    if (!isPreviewableText(selectedEntry.path, selectedEntry.bytes)) return null;
    return new TextDecoder().decode(selectedEntry.bytes);
  }, [selectedEntry]);

  const totalUncompressed = useMemo(
    () => entries.reduce((sum, e) => sum + e.size, 0),
    [entries]
  );

  const handleExtractEntry = (entry: ZipEntryItem) => {
    const filename = entry.path.split("/").pop() || "extracted-file";
    downloadBlob(new Blob([entry.bytes.slice()]), filename);
    notify(`Extracted ${filename}`, "success");
  };

  const archivePreset =
    tool.slug === "zip-extractor"
      ? {
          emptyTitle: "Drop a .zip archive to browse and extract selected files",
          primaryLabel: "Open .zip archive",
          primaryAction: () => zipRef.current?.click(),
        }
      : tool.slug === "zip-creator"
        ? {
            emptyTitle: "Drop or add files to bundle into a compressed .zip",
            primaryLabel: "Choose files to pack",
            primaryAction: () => packRef.current?.click(),
          }
        : {
            emptyTitle: "Drop a .zip archive to extract, or drop files to pack",
            primaryLabel: "Open .zip archive",
            primaryAction: () => zipRef.current?.click(),
          };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={zipRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void unpackZipFile(f);
          e.target.value = "";
        }}
      />
      <input
        ref={packRef}
        type="file"
        multiple
        className="sr-only"
        onChange={(e) => {
          const list = e.target.files ? Array.from(e.target.files) : [];
          void addFilesToArchive(list);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => zipRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FolderArchive className="size-3.5 text-[var(--accent)]" />
            <span>Open .zip</span>
          </button>

          <button
            type="button"
            onClick={() => packRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5" />
            <span>Add Files</span>
          </button>

          <button
            type="button"
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Generate Sample ZIP</span>
          </button>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEntries([]);
                setSelectedPath(null);
                onClearStagedInput();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Compression level"
            value={compressionLevel}
            onChange={(e) =>
              setCompressionLevel(Number(e.target.value) as 0 | 6 | 9)
            }
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value={0}>Level 0 (Store)</option>
            <option value={6}>Level 6 (Balanced)</option>
            <option value={9}>Level 9 (Max)</option>
          </select>

          <button
            type="button"
            disabled={status === "running" || entries.length === 0}
            onClick={() => void handlePackDownload()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Download .zip</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const dropped = Array.from(e.dataTransfer.files);
          if (
            dropped.length === 1 &&
            dropped[0].name.toLowerCase().endsWith(".zip")
          ) {
            void unpackZipFile(dropped[0]);
          } else {
            void addFilesToArchive(dropped);
          }
        }}
        className={`min-h-[380px] ${isDragging ? "bg-[var(--accent-soft)]" : ""}`}
      >
        {entries.length === 0 ? (
          <div className="p-6">
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                {archivePreset.emptyTitle}
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Runs off-thread via fflate inside a Web Worker. Inspect contents, preview text files, remove entries, and export compressed archives.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={archivePreset.primaryAction}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FolderArchive className="size-3.5" />
                  {archivePreset.primaryLabel}
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateSample()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample ZIP
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[360px_minmax(0,1fr)]">
            {/* Left: Entry Tree */}
            <div className="border-b border-[var(--border-subtle)] p-4 lg:border-b-0 lg:border-r">
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter entries…"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="max-h-[340px] space-y-1 overflow-y-auto">
                {filteredEntries.map((entry) => {
                  const active = entry.path === selectedPath;
                  return (
                    <div
                      key={entry.path}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                        active
                          ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                          : "hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPath(entry.path)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <FileText className="size-3.5 shrink-0 text-[var(--accent)]" />
                        <span className="truncate font-[family-name:var(--font-mono)]">
                          {entry.path}
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
                          {entry.isDir ? "dir" : formatBytes(entry.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEntries((prev) =>
                              prev.filter((item) => item.path !== entry.path)
                            );
                            if (selectedPath === entry.path) {
                              setSelectedPath(null);
                            }
                          }}
                          aria-label={`Remove ${entry.path}`}
                          className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--rose)]"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Entry Inspector & Extract */}
            <div className="p-5 sm:p-6">
              {selectedEntry ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)]">
                        {selectedEntry.path}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {selectedEntry.isDir
                          ? "Directory"
                          : `Uncompressed size: ${formatBytes(selectedEntry.size)}`}
                      </p>
                    </div>

                    {!selectedEntry.isDir && (
                      <button
                        type="button"
                        onClick={() => handleExtractEntry(selectedEntry)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]"
                      >
                        <Download className="size-3.5" />
                        Extract file
                      </button>
                    )}
                  </div>

                  {selectedPreviewText !== null ? (
                    <pre className="max-h-[300px] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
                      {selectedPreviewText}
                    </pre>
                  ) : (
                    <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs text-[var(--text-muted)]">
                      {selectedEntry.isDir
                        ? "Directory entry"
                        : "Binary entry — click Extract file to save locally."}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-[260px] items-center justify-center text-xs text-[var(--text-muted)]">
                  Select an entry on the left to inspect or extract it.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span
          className={`flex items-center gap-1.5 font-medium ${
            error ? "text-[var(--rose)]" : "text-[var(--accent)]"
          }`}
        >
          {error && <AlertCircle className="size-3.5" />}
          {error
            ? error
            : status === "running"
              ? "Running fflate in Web Worker…"
              : `${entries.length} entries · ${formatBytes(totalUncompressed)} total${
                  durationMs !== null ? ` · ${durationMs} ms` : ""
                }`}
        </span>
        <span className="text-[var(--text-muted)]">
          fflate Web Worker · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
