"use client";

import { Download, FileUp, Layers, Sparkles, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { flattenPdfFile, generateSamplePdfFile } from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfFlatten({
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
  const [busy, setBusy] = useState(false);
  const [resultInfo, setResultInfo] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    setResultInfo(null);
    onRecordFile(file, "pdf-flatten");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleFlatten = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const { bytes, fieldCount } = await flattenPdfFile(sourceFile);
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      downloadBlob(
        blob,
        `${sourceFile.name.replace(/\.pdf$/i, "")}-flattened.pdf`
      );
      setResultInfo(
        `Flattened ${fieldCount} interactive form field(s) · Output ${formatBytes(blob.size)}`
      );
      notify("Exported flattened PDF", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Flatten failed", "warn");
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
                setResultInfo(null);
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
          onClick={() => void handleFlatten()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Flattening…" : "Flatten & Download"}</span>
        </button>
      </div>

      <div className="p-6">
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
          <Layers className="size-8 text-[var(--accent)]" />
          {sourceFile ? (
            <>
              <p className="mt-3 font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
                {sourceFile.name}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {formatBytes(sourceFile.size)} · Locks fillable AcroForm fields into static page content
              </p>
              {resultInfo && (
                <p className="mt-3 rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)]">
                  {resultInfo}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 max-w-md text-xs text-[var(--text-muted)]">
              Open any PDF with fillable form fields to flatten them into static, non-editable pages locally.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
