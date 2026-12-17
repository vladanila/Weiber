"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  Download,
  FileUp,
  Highlighter,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { rasterizePdfPages } from "@/lib/pdfRasterTools";
import {
  annotatePdfFile,
  generateSamplePdfFile,
  readPdfMetadata,
  type PdfAnnotationBox,
} from "@/lib/pdfTools";
import { useObjectUrl } from "@/lib/useObjectUrl";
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
  const [annotations, setAnnotations] = useState<PdfAnnotationBox[]>([]);
  const [kind, setKind] = useState<"highlight" | "note">("note");
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageBlob, setPageBlob] = useState<Blob | null>(null);
  const [noteText, setNoteText] = useState("Reviewed & approved");
  const [xPct, setXPct] = useState(12);
  const [yPct, setYPct] = useState(25);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const pageUrl = useObjectUrl(pageBlob);

  useEffect(() => {
    if (!sourceFile) return;
    let cancelled = false;
    void (async () => {
      try {
        const bytes = new Uint8Array(await sourceFile.arrayBuffer());
        const meta = await readPdfMetadata(bytes);
        const pages = await rasterizePdfPages(bytes, {
          dpi: 110,
          format: "image/png",
          quality: 92,
          pageNumbers: [pageNumber],
        });
        if (cancelled) return;
        setTotalPages(meta.pageCount);
        setPageBlob(pages[0]?.blob ?? null);
      } catch {
        // Ignore render failures
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sourceFile, pageNumber]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    setPageNumber(1);
    onRecordFile(file, "pdf-annotator");
  };

  const handleSample = async () => {
    const sample = await generateSamplePdfFile();
    handleLoad(sample);
    notify("Loaded 3-page sample PDF", "info");
  };

  const placeAt = (xPercent: number, yPercent: number) => {
    setXPct(Math.round(xPercent));
    setYPct(Math.round(yPercent));
    setAnnotations((prev) => [
      ...prev,
      {
        id: `ann-${Date.now()}`,
        pageNumber,
        kind,
        xPct: Math.min(0.85, Math.max(0.02, xPercent / 100)),
        yPct: Math.min(0.92, Math.max(0.02, yPercent / 100)),
        wPct: kind === "highlight" ? 0.36 : 0.28,
        hPct: kind === "highlight" ? 0.045 : 0.065,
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

  const activePageAnnotations = annotations.filter((a) => a.pageNumber === pageNumber);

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
                setPageBlob(null);
                setAnnotations([]);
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

      <WorkspaceSplit initial={310} className="gap-6 p-5 sm:p-6">
        <div className="space-y-3">
          {sourceFile && pageUrl ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-[family-name:var(--font-mono)]">
                  {sourceFile.name} ({formatBytes(sourceFile.size)})
                </span>
                <span>Click anywhere on page {pageNumber} to place {kind}</span>
              </div>
              <div
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const xp = ((e.clientX - rect.left) / rect.width) * 100;
                  const yp = ((e.clientY - rect.top) / rect.height) * 100;
                  placeAt(xp, yp);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") placeAt(xPct, yPct);
                }}
                className="relative cursor-crosshair overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-white shadow-xs"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pageUrl} alt={`PDF Page ${pageNumber}`} className="w-full select-none" />
                {activePageAnnotations.map((ann) => (
                  <div
                    key={ann.id}
                    style={{
                      left: `${ann.xPct * 100}%`,
                      top: `${ann.yPct * 100}%`,
                      width: `${ann.wPct * 100}%`,
                      height: `${ann.hPct * 100}%`,
                    }}
                    className={`pointer-events-none absolute flex items-center px-1.5 text-[10px] font-bold ${
                      ann.kind === "highlight"
                        ? "bg-yellow-300/50"
                        : "rounded border border-amber-500 bg-amber-100/95 text-amber-950 shadow-xs"
                    }`}
                  >
                    {ann.kind === "note" ? ann.text : ""}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
              Open a PDF or load the sample, then click directly on the rendered page to place sticky notes and highlights.
            </div>
          )}

          {annotations.length > 0 && (
            <div className="space-y-1.5">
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
          )}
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
                max={totalPages}
                value={pageNumber}
                onChange={(e) =>
                  setPageNumber(Math.min(totalPages, Math.max(1, Number(e.target.value))))
                }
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
            onClick={() => placeAt(xPct, yPct)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Plus className="size-3.5" />
            <span>Add at ({xPct}%, {yPct}%)</span>
          </button>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
