"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { CopyPlus, Download, FileUp, Sparkles, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { duplicatePdfPages, generateSamplePdfFile } from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfDuplicate({
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" &&
    stagedInput.file &&
    (stagedInput.file.type === "application/pdf" ||
      stagedInput.file.name.toLowerCase().endsWith(".pdf"))
      ? stagedInput.file
      : null
  );
  const [pageNumber, setPageNumber] = useState(1);
  const [copies, setCopies] = useState(1);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "pdf-duplicate");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleDuplicate = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const bytes = await duplicatePdfPages(sourceFile, pageNumber, copies);
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      downloadBlob(
        blob,
        `${sourceFile.name.replace(/\.pdf$/i, "")}-duplicated.pdf`
      );
      notify(`Duplicated page ${pageNumber} (${copies} extra copy/copies)`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Duplicate failed", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(e) => {
          handleLoad(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{sourceFile ? "Replace PDF" : "Open PDF"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample PDF</span>
          </button>
          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                onClearStagedInput();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!sourceFile || busy}
          onClick={() => void handleDuplicate()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Duplicating…" : "Duplicate & Download"}</span>
        </button>
      </div>

      <WorkspaceSplit initial={300} className="gap-6 p-5 sm:p-6">
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center">
          <CopyPlus className="size-8 text-[var(--accent)]" />
          {sourceFile ? (
            <>
              <p className="mt-3 font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
                {sourceFile.name}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {formatBytes(sourceFile.size)} · Inserting {copies} copy/copies after page {pageNumber}
              </p>
            </>
          ) : (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Open a PDF or load the sample to duplicate any page inline within the document.
            </p>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Page to Copy</label>
            <input
              type="number"
              min={1}
              value={pageNumber}
              onChange={(e) => setPageNumber(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Extra Copies (1–20)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={copies}
              onChange={(e) => setCopies(Math.min(20, Math.max(1, Number(e.target.value))))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
