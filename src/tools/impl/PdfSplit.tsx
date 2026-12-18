"use client";

import { PagePreview } from "@/components/PagePreview";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { zipSync } from "fflate";
import {
  AlertCircle,
  Archive,
  Download,
  FileUp,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  buildSplitChunkSpecs,
  readPdfMetadata,
  splitPdfIntoFiles,
  type PdfSplitOutputFile,
} from "@/lib/pdfTools";
import { usePdfSource } from "@/lib/usePdfSource";
import type { ToolComponentProps } from "@/tools/types";

type SplitMode = "every-page" | "every-n" | "ranges";

export default function PdfSplit({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>("every-page");
  const [everyN, setEveryN] = useState(2);
  const [rangeInput, setRangeInput] = useState("1-2, 3");
  const [outputs, setOutputs] = useState<PdfSplitOutputFile[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoaded = useCallback(
    async (nextBytes: Uint8Array, nextFile: File) => {
      const info = await readPdfMetadata(nextBytes);
      setPageCount(info.pageCount);
      setOutputs([]);
      if (info.pageCount >= 2) {
        setRangeInput(`1-${Math.ceil(info.pageCount / 2)}, ${Math.ceil(info.pageCount / 2) + 1}-${info.pageCount}`);
      } else {
        setRangeInput("1");
      }
      notify(`Loaded ${nextFile.name} (${info.pageCount} pages)`, "success");
    },
    [notify]
  );

  const pdf = usePdfSource({
    toolSlug: tool.slug,
    stagedInput,
    onClearStagedInput,
    onRecordFile,
    notify,
    onLoaded: handleLoaded,
    onReset: () => {
      setPageCount(0);
      setOutputs([]);
    },
  });

  const plannedChunks = useMemo(() => {
    if (pageCount === 0 || !pdf.file) return [];
    return buildSplitChunkSpecs(
      pageCount,
      mode,
      everyN,
      rangeInput,
      pdf.file.name
    );
  }, [pageCount, pdf.file, mode, everyN, rangeInput]);

  const handleSplit = async () => {
    if (!pdf.bytes || plannedChunks.length === 0) {
      notify("Define at least one valid page split range", "warn");
      return;
    }
    pdf.setBusy(true);
    try {
      const files = await splitPdfIntoFiles(pdf.bytes, plannedChunks);
      setOutputs(files);
      notify(`Split into ${files.length} PDF files locally`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to split PDF", "warn");
    } finally {
      pdf.setBusy(false);
    }
  };

  const handleDownloadZip = () => {
    if (outputs.length === 0 || !pdf.file) return;
    const entries: Record<string, Uint8Array> = {};
    for (const f of outputs) {
      entries[f.filename] = f.bytes;
    }
    const zipped = zipSync(entries, { level: 6 });
    const stem = pdf.file.name.replace(/\.pdf$/i, "") || "split";
    downloadBlob(
      new Blob([zipped.slice()], { type: "application/zip" }),
      `${stem}-split-pdfs.zip`
    );
    notify(`Downloaded ZIP with ${outputs.length} PDFs`, "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,application/pdf"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pdf.loadFile(f);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Select PDF</span>
          </button>

          <button
            type="button"
            disabled={pdf.busy}
            onClick={() => void pdf.loadSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample PDF</span>
          </button>

          {pageCount > 0 && (
            <button
              type="button"
              onClick={pdf.clear}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pageCount === 0 || plannedChunks.length === 0 || pdf.busy}
            onClick={() => void handleSplit()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-45"
          >
            <Scissors className="size-3.5 text-[var(--accent)]" />
            <span>Split ({plannedChunks.length})</span>
          </button>

          <button
            type="button"
            disabled={outputs.length === 0}
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
          >
            <Archive className="size-3.5" />
            <span>Download ZIP ({outputs.length})</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={300}>
        <div
          {...pdf.dragHandlers}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            pdf.isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {pdf.error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{pdf.error}</span>
            </div>
          )}

          {pageCount === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop a PDF to split into multiple documents
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Split every page, every N pages, or custom comma-separated page ranges and download individually or as one ZIP archive.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select PDF
                </button>
                <button
                  type="button"
                  onClick={() => void pdf.loadSample()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Load Sample PDF
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {outputs.length > 0
                    ? `Generated ${outputs.length} PDF files`
                    : `Planned Split Preview (${plannedChunks.length} PDFs)`}
                </p>
                {outputs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOutputs([])}
                    className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Back to plan
                  </button>
                )}
              </div>

              {outputs.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {outputs.map((out) => (
                    <div
                      key={out.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                          {out.filename}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          Pages: {out.pageNumbers.join(", ")} · {formatBytes(out.bytes.byteLength)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadBlob(
                            new Blob([out.bytes.slice()], {
                              type: "application/pdf",
                            }),
                            out.filename
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                      >
                        <Download className="size-3.5" />
                        Save
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {plannedChunks.map((chunk) => (
                    <div
                      key={chunk.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3"
                    >
                      <p className="truncate font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                        {chunk.filename}
                      </p>
                      {pdf.bytes && <div className="mt-2 flex gap-2 overflow-x-auto border-l-2 border-[var(--accent)] pl-2">
                        {chunk.pages.map((page, i) => (
                          <div key={i} className="min-w-28 flex-1 text-center text-xs">
                            <PagePreview bytes={pdf.bytes!} page={page} />
                            {i === 0 ? "Start · " : ""}Page {page}
                          </div>
                        ))}
                      </div>}
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {chunk.label} ({chunk.pages.length}{" "}
                        {chunk.pages.length === 1 ? "page" : "pages"})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls Rail */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Source Pages</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                {pageCount}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Output Files</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent)]">
                {plannedChunks.length}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Split Mode
            </p>
            <div className="space-y-1.5">
              {(
                [
                  { id: "every-page", label: "Every single page" },
                  { id: "every-n", label: "Every N pages" },
                  { id: "ranges", label: "Custom ranges (ZIP)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setMode(opt.id);
                    setOutputs([]);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    mode === opt.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {mode === "every-n" && (
            <div className="space-y-1.5">
              <label
                htmlFor="split-every-n"
                className="block font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Pages per PDF
              </label>
              <input
                id="split-every-n"
                type="number"
                min={1}
                max={Math.max(1, pageCount)}
                value={everyN}
                onChange={(e) => {
                  setEveryN(Math.max(1, Number(e.target.value) || 1));
                  setOutputs([]);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}

          {mode === "ranges" && (
            <div className="space-y-1.5">
              <label
                htmlFor="split-ranges"
                className="block font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Comma-Separated Parts
              </label>
              <input
                id="split-ranges"
                type="text"
                value={rangeInput}
                onChange={(e) => {
                  setRangeInput(e.target.value);
                  setOutputs([]);
                }}
                placeholder="e.g. 1-2, 3"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                Each comma-separated segment produces its own PDF file.
              </p>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {pdf.file
            ? `${pdf.file.name} (${formatBytes(pdf.file.size)}) · ${pageCount} pages`
            : "Ready to split PDF locally"}
        </span>
        <span className="text-[var(--text-muted)]">
          Split via pdf-lib · Packaged via fflate ZIP · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
