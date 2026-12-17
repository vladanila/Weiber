"use client";

import {
  Download,
  FileUp,
  FolderOpen,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadText } from "@/lib/browser";
import {
  analyzeFileCollection,
  generateSampleCollectionFiles,
  type FileCollectionAnalysis,
} from "@/lib/fileTools";
import type { ToolComponentProps } from "@/tools/types";

export default function FolderAnalyzer({
  tool,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [analysis, setAnalysis] = useState<FileCollectionAnalysis | null>(null);
  const [extFilter, setExtFilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const folderRef = useRef<HTMLInputElement | null>(null);

  const runAnalysis = async (list: File[]) => {
    if (list.length === 0) return;
    setBusy(true);
    try {
      const res = await analyzeFileCollection(list);
      setAnalysis(res);
      setExtFilter("all");
      onRecordFile(list[0], tool.slug);
      notify(`Analyzed ${list.length} files (${formatBytes(res.totalBytes)})`, "success");
    } finally {
      setBusy(false);
    }
  };

  const sortedItems = useMemo(() => {
    if (!analysis) return [];
    return [...analysis.hashedItems]
      .filter((item) => {
        if (extFilter === "all") return true;
        const ext = item.file.name.includes(".")
          ? `.${item.file.name.split(".").pop()!.toLowerCase()}`
          : "(no ext)";
        return ext === extFilter;
      })
      .sort((a, b) => b.file.size - a.file.size);
  }, [analysis, extFilter]);

  const handleExportCsv = () => {
    if (!analysis) return;
    const rows = [
      ["Path", "Bytes", "Formatted Size", "SHA-256"],
      ...sortedItems.map((i) => [
        `"${i.relPath.replace(/"/g, '""')}"`,
        String(i.file.size),
        `"${formatBytes(i.file.size)}"`,
        i.sha256,
      ]),
    ]
      .map((r) => r.join(","))
      .join("\n");
    downloadText(rows, "weiber-folder-report.csv", "text/csv");
    notify("Downloaded CSV inventory report", "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        className="sr-only"
        onChange={(e) => {
          void runAnalysis(e.target.files ? Array.from(e.target.files) : []);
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
          void runAnalysis(e.target.files ? Array.from(e.target.files) : []);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => folderRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FolderOpen className="size-3.5 text-[var(--accent)]" />
            <span>Choose Folder</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5" />
            <span>Add Files</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAnalysis(generateSampleCollectionFiles())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Folder</span>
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
          disabled={!analysis}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Export CSV Report</span>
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
          void runAnalysis(Array.from(e.dataTransfer.files));
        }}
        className={`min-h-[380px] p-5 sm:p-6 ${isDragging ? "bg-[var(--accent-soft)]" : ""}`}
      >
        {!analysis ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
            <p className="text-base font-bold text-[var(--text-primary)]">
              Inspect folder size distribution &amp; file types locally
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
              Count files by extension, spot largest space consumers inside a directory tree, and export a CSV inventory report in-browser.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => folderRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
              >
                <FolderOpen className="size-3.5" />
                Choose Folder
              </button>
              <button
                type="button"
                onClick={() => void runAnalysis(generateSampleCollectionFiles())}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Sparkles className="size-3.5 text-[var(--amber)]" />
                Try Sample Folder
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            {/* Extension Breakdown */}
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                <p className="text-xs text-[var(--text-muted)]">Total Directory Footprint</p>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--text-primary)]">
                  {formatBytes(analysis.totalBytes)}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {analysis.totalFiles} files across {analysis.extensionBuckets.length} types
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    By Extension
                  </span>
                  {extFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setExtFilter("all")}
                      className="font-semibold text-[var(--accent)] hover:underline"
                    >
                      Show all
                    </button>
                  )}
                </div>

                {analysis.extensionBuckets.map((b) => {
                  const pct = analysis.totalBytes
                    ? Math.round((b.totalBytes / analysis.totalBytes) * 100)
                    : 0;
                  const active = extFilter === b.ext;
                  return (
                    <button
                      key={b.ext}
                      type="button"
                      onClick={() => setExtFilter(active ? "all" : b.ext)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                          {b.ext} ({b.count})
                        </span>
                        <span className="font-[family-name:var(--font-mono)] text-[var(--text-secondary)]">
                          {formatBytes(b.totalBytes)} · {pct}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Largest Files Table */}
            <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5">File Path</th>
                    <th className="px-4 py-2.5 text-right">Size</th>
                    <th className="px-4 py-2.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {sortedItems.map((item, idx) => {
                    const share = analysis.totalBytes
                      ? ((item.file.size / analysis.totalBytes) * 100).toFixed(1)
                      : "0.0";
                    return (
                      <tr key={`${item.relPath}-${idx}`} className="hover:bg-[var(--bg-elevated)]/40">
                        <td className="max-w-[320px] truncate px-4 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                          {item.relPath}
                        </td>
                        <td className="px-4 py-2 text-right font-[family-name:var(--font-mono)] font-semibold text-[var(--text-secondary)]">
                          {formatBytes(item.file.size)}
                        </td>
                        <td className="px-4 py-2 text-right font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                          {share}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {analysis
            ? `${analysis.totalFiles} files · ${formatBytes(analysis.totalBytes)}`
            : "Ready to analyze directory contents"}
        </span>
        <span className="text-[var(--text-muted)]">
          Scanned strictly in-browser · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
