"use client";

import {
  Download,
  FileUp,
  Highlighter,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  annotatePdfFile,
  generateSamplePdfFile,
  type PdfAnnotationBox,
} from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfAnnotator({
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
  const [annotations, setAnnotations] = useState<PdfAnnotationBox[]>([
    {
      id: "ann-1",
      pageNumber: 1,
      kind: "highlight",
      xPct: 0.1,
      yPct: 0.18,
      wPct: 0.55,
      hPct: 0.05,
    },
  ]);
  const [kind, setKind] = useState<"highlight" | "note">("note");
  const [pageNumber, setPageNumber] = useState(1);
  const [noteText, setNoteText] = useState("Reviewed & approved");
  const [xPct, setXPct] = useState(12);
  const [yPct, setYPct] = useState(25);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "pdf-annotator");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const handleAdd = () => {
    setAnnotations((prev) => [
      ...prev,
      {
        id: `ann-${Date.now()}`,
        pageNumber,
        kind,
        xPct: xPct / 100,
        yPct: yPct / 100,
        wPct: kind === "highlight" ? 0.5 : 0.36,
        hPct: kind === "highlight" ? 0.045 : 0.07,
        text: kind === "note" ? noteText : undefined,
      },
    ]);
  };

  const handleExport = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const bytes = await annotatePdfFile(sourceFile, annotations);
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      downloadBlob(
        blob,
        `${sourceFile.name.replace(/\.pdf$/i, "")}-annotated.pdf`
      );
      notify(`Exported PDF with ${annotations.length} annotation(s)`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Annotation export failed", "warn");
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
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
          disabled={!sourceFile || annotations.length === 0 || busy}
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Exporting…" : `Export (${annotations.length})`}</span>
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          {sourceFile ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
              <p className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                {sourceFile.name} ({formatBytes(sourceFile.size)})
              </p>
              <p className="mt-1 text-[var(--text-muted)]">
                Queued annotations ({annotations.length}):
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
              Open a PDF or load the sample, then add highlight bars and sticky notes below.
            </div>
          )}

          <div className="space-y-2">
            {annotations.map((ann) => (
              <div
                key={ann.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  {ann.kind === "highlight" ? (
                    <Highlighter className="size-3.5 text-[var(--amber)]" />
                  ) : (
                    <StickyNote className="size-3.5 text-[var(--accent)]" />
                  )}
                  <span className="font-semibold text-[var(--text-primary)]">
                    Page {ann.pageNumber} · {ann.kind === "highlight" ? "Highlight" : ann.text}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAnnotations((prev) => prev.filter((item) => item.id !== ann.id))
                  }
                  className="text-[var(--text-muted)] hover:text-[var(--rose)]"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setKind("note")}
              className={`rounded-xl border py-2 font-semibold ${
                kind === "note"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              Sticky Note
            </button>
            <button
              type="button"
              onClick={() => setKind("highlight")}
              className={`rounded-xl border py-2 font-semibold ${
                kind === "highlight"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              Highlight Bar
            </button>
          </div>

          {kind === "note" && (
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">Note Text</label>
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="font-semibold text-[var(--text-primary)]">Page</label>
              <input
                type="number"
                min={1}
                value={pageNumber}
                onChange={(e) => setPageNumber(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[var(--text-primary)]">X %</label>
              <input
                type="number"
                min={0}
                max={90}
                value={xPct}
                onChange={(e) => setXPct(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[var(--text-primary)]">Y %</label>
              <input
                type="number"
                min={0}
                max={90}
                value={yPct}
                onChange={(e) => setYPct(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Plus className="size-3.5" />
            <span>Add Annotation</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
