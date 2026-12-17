"use client";

import { zipSync } from "fflate";
import {
  Archive,
  CheckCircle2,
  FileUp,
  FolderOpen,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  analyzeFileCollection,
  generateSampleCollectionFiles,
  type FileCollectionAnalysis,
} from "@/lib/fileTools";
import type { ToolComponentProps } from "@/tools/types";

export default function DuplicateFinder({
  tool,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [analysis, setAnalysis] = useState<FileCollectionAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);

  const inspectFiles = async (list: File[]) => {
    if (list.length === 0) return;
    setBusy(true);
    try {
      const res = await analyzeFileCollection(list);
      setAnalysis(res);
      onRecordFile(list[0], tool.slug);
      notify(
        res.duplicateGroups.length > 0
          ? `Found ${res.duplicateGroups.length} duplicate group(s)`
          : "All inspected files have unique content hashes",
        "success"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExportUniqueZip = async () => {
    if (!analysis || analysis.uniqueFiles.length === 0) return;
    const entries: Record<string, Uint8Array> = {};
    const seen = new Map<string, number>();

    for (const file of analysis.uniqueFiles) {
      let name = file.name;
      const count = seen.get(name) ?? 0;
      seen.set(name, count + 1);
      if (count > 0) {
        const dot = name.lastIndexOf(".");
        name =
          dot > 0
            ? `${name.slice(0, dot)}-${count + 1}${name.slice(dot)}`
            : `${name}-${count + 1}`;
      }
      entries[name] = new Uint8Array(await file.arrayBuffer());
    }

    const zipped = zipSync(entries, { level: 6 });
    downloadBlob(
      new Blob([zipped.slice()], { type: "application/zip" }),
      "weiber-deduplicated.zip"
    );
    notify(
      `Exported clean ZIP (${analysis.uniqueFiles.length} unique files)`,
      "success"
    );
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        className="sr-only"
        onChange={(e) => {
          void inspectFiles(e.target.files ? Array.from(e.target.files) : []);
          e.target.value = "";
        }}
      />
      <input
        ref={folderRef}
        type="file"
        multiple
        {...({ webkitdirectory: "" } as Record<string, string>)}
        className="sr-only"
        onChange={(e) => {
          void inspectFiles(e.target.files ? Array.from(e.target.files) : []);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Select Files</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => folderRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <FolderOpen className="size-3.5" />
            <span>Scan Folder</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void inspectFiles(generateSampleCollectionFiles())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Folder Set</span>
          </button>
          {analysis && (
            <button
              type="button"
              onClick={() => setAnalysis(null)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!analysis || analysis.uniqueFiles.length === 0}
          onClick={() => void handleExportUniqueZip()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Archive className="size-3.5" />
          <span>Export Unique ZIP ({analysis?.uniqueFiles.length ?? 0})</span>
        </button>
      </div>

      {/* Body */}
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
          void inspectFiles(Array.from(e.dataTransfer.files));
        }}
        className={`min-h-[380px] p-5 sm:p-6 ${isDragging ? "bg-[var(--accent-soft)]" : ""}`}
      >
        {!analysis ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
            <p className="text-base font-bold text-[var(--text-primary)]">
              Drop files or select a folder to find exact duplicates
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
              Hashes every file locally using Web Crypto SHA-256 so identical copies are detected even under different filenames, then lets you export a deduplicated ZIP.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
              >
                <FileUp className="size-3.5" />
                Select Files
              </button>
              <button
                type="button"
                onClick={() => void inspectFiles(generateSampleCollectionFiles())}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Sparkles className="size-3.5 text-[var(--amber)]" />
                Try Sample Set
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                <p className="text-xs text-[var(--text-muted)]">Scanned Files</p>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)]">
                  {analysis.totalFiles}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                <p className="text-xs text-[var(--text-muted)]">Unique Files</p>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--accent)]">
                  {analysis.uniqueFiles.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                <p className="text-xs text-[var(--text-muted)]">Duplicate Sets</p>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--text-primary)]">
                  {analysis.duplicateGroups.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                <p className="text-xs text-[var(--text-muted)]">Duplicate Waste</p>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-lg font-bold text-[var(--amber)]">
                  {formatBytes(analysis.wastedBytes)}
                </p>
              </div>
            </div>

            {analysis.duplicateGroups.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--emerald)]/30 bg-[var(--emerald)]/10 p-5 text-sm font-medium text-[var(--text-primary)]">
                <CheckCircle2 className="size-5 text-[var(--emerald)]" />
                <span>Zero duplicate files found across all {analysis.totalFiles} items.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Duplicate Clusters (Matched by SHA-256)
                </h2>
                {analysis.duplicateGroups.map((group) => (
                  <div
                    key={group.sha256}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 text-xs">
                      <span className="font-bold text-[var(--text-primary)]">
                        {group.files.length} identical copies · {formatBytes(group.size)} each
                      </span>
                      <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                        SHA-256: {group.sha256.slice(0, 16)}…
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {group.files.map((f, idx) => (
                        <span
                          key={`${f.name}-${idx}`}
                          className={`rounded-lg border px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs ${
                            idx === 0
                              ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {f.name} {idx === 0 ? "(keep)" : "(dup)"}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {analysis
            ? `${analysis.totalFiles} scanned (${formatBytes(analysis.totalBytes)})`
            : "Ready to hash & deduplicate files"}
        </span>
        <span className="text-[var(--text-muted)]">
          Web Crypto SHA-256 · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
