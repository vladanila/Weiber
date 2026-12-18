"use client";

import { LivePreview } from "@/components/PagePreview";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Hash, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  addPageNumbersToPdf,
  generateSamplePdfFile,
  type PageNumberPosition,
} from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfPageNumbers({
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
  const [position, setPosition] = useState<PageNumberPosition>("bottom-center");
  const [fontSize, setFontSize] = useState(11);
  const [startNumber, setStartNumber] = useState(1);
  const [format, setFormat] = useState<"page-of" | "number-only">("page-of");
  const [busy, setBusy] = useState(false);
  const [outputFile, setOutputFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const buildOutput = useCallback((file: File) =>
    addPageNumbersToPdf(file, { position, fontSize, startNumber, format }),
    [position, fontSize, startNumber, format]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setOutputFile(null);
    setSourceFile(file);
    onRecordFile(file, "pdf-page-numbers");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleExport = async (download = true) => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const bytes = await buildOutput(sourceFile);
      const outName = `${sourceFile.name.replace(/\.pdf$/i, "")}-numbered.pdf`;
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      setOutputFile(new File([blob], outName, { type: "application/pdf" }));
      if (download) downloadBlob(blob, outName);
      notify(download ? "Exported numbered PDF" : "PDF ready. Choose the next tool.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to add page numbers", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <fieldset disabled={busy} onChangeCapture={() => setOutputFile(null)}
      className="studio-card min-w-0 overflow-hidden rounded-3xl">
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
                setOutputFile(null);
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
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Numbering…" : "Download PDF"}</span>
        </button>
      </div>

      <WorkspaceSplit initial={300} className="gap-6 p-5 sm:p-6">
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center">
          {!sourceFile && <Hash className="size-8 text-[var(--accent)]" />}
          {sourceFile ? (
            <>
              <LivePreview file={sourceFile} build={buildOutput} />
              <p className="mt-3 font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
                {sourceFile.name}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {formatBytes(sourceFile.size)} · Format:{" "}
                {format === "page-of" ? `Page ${startNumber} of N` : `${startNumber}`}
              </p>
            </>
          ) : (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Open a PDF or load the sample to stamp customizable page numbers on every page.
            </p>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">
              Position
            </label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as PageNumberPosition)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-center">Top Center</option>
              <option value="top-right">Top Right</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">
              Format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "page-of" | "number-only")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="page-of">Page 1 of N</option>
              <option value="number-only">1, 2, 3…</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">
                Start At
              </label>
              <input
                type="number"
                min={1}
                value={startNumber}
                onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">
                Font Size
              </label>
              <input
                type="number"
                min={8}
                max={24}
                value={fontSize}
                onChange={(e) => setFontSize(Math.max(8, Number(e.target.value)))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
          </div>
        </aside>
      </WorkspaceSplit>
      {sourceFile && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={outputFile}
            onPrepare={() => void handleExport(false)}
            currentSlug="pdf-page-numbers"
          />
        </div>
      )}
    </fieldset>
  );
}
