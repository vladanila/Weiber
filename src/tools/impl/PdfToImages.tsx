"use client";

import { PagePreview } from "@/components/PagePreview";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { ToolChainBar } from "@/components/ToolChainBar";

import { zipSync } from "fflate";
import {
  AlertCircle,
  Archive,
  Download,
  FileImage,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  inspectPdfWithPdfJs,
  resolvePageSelection,
  rasterizePdfPages,
  type PdfInspectionSummary,
  type RenderedPdfPage,
} from "@/lib/pdfRasterTools";
import { generateSamplePdfFile } from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

const OUTPUT_FORMATS = [
  { mime: "image/png" as const, label: "PNG", ext: "png" },
  { mime: "image/webp" as const, label: "WebP", ext: "webp" },
  { mime: "image/jpeg" as const, label: "JPEG", ext: "jpg" },
];

export default function PdfToImages({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [summary, setSummary] = useState<PdfInspectionSummary | null>(null);
  const [rangeText, setRangeText] = useState<string | null>(null);
  const loadId = useRef(0);
  const [dpi, setDpi] = useState(150);
  const [format, setFormat] = useState<"image/png" | "image/webp" | "image/jpeg">(
    "image/png"
  );
  const [quality, setQuality] = useState(90);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffLoadedRef = useRef<string | null>(null);

  const selection = useMemo(() => summary
    ? resolvePageSelection(rangeText, summary.pageCount)
    : { pages: [], error: null }, [summary, rangeText]);
  const targetPages = selection.pages;
  const selectedPages = new Set(targetPages);
  const renderRequest = useMemo(() => ({ pdfBytes, targetPages, dpi, format, quality }),
    [pdfBytes, targetPages, dpi, format, quality]);
  const [output, setOutput] = useState<{ request: typeof renderRequest; pages: RenderedPdfPage[] } | null>(null);
  const rendered = output?.request === renderRequest ? output.pages : [];

  const loadPdfFile = useCallback(
    async (file: File) => {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        notify("Please select a .pdf document", "warn");
        return;
      }
      const id = ++loadId.current;
      setError(null);
      setPdfFile(null);
      setPdfBytes(null);
      setSummary(null);
      setProgress(null);
      setOutput(null);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const info = await inspectPdfWithPdfJs(bytes);
        if (loadId.current !== id) return;
        setPdfFile(file);
        setPdfBytes(bytes);
        setSummary(info);
        setRangeText(null);
        onRecordFile(file, tool.slug);
        notify(`Loaded ${file.name} (${info.pageCount} pages)`, "success");
      } catch (err) {
        if (loadId.current === id) setError(err instanceof Error ? err.message : "Unable to read PDF");
      }
    },
    [notify, onRecordFile, tool.slug]
  );

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    if (handoffLoadedRef.current === stagedInput.id) return;
    const isPdf =
      stagedInput.mime === "application/pdf" ||
      stagedInput.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) return;
    const file = stagedInput.file;
    const timer = window.setTimeout(() => {
      handoffLoadedRef.current = stagedInput.id;
      onClearStagedInput();
      void loadPdfFile(file);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [loadPdfFile, onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!pdfBytes || targetPages.length === 0) return;
    let active = true;

    const timer = window.setTimeout(() => {
      setError(null);
      setProgress({ done: 0, total: targetPages.length });
      void rasterizePdfPages(pdfBytes, {
        pageNumbers: targetPages,
        dpi,
        format,
        quality,
        onProgress: (done, total) => {
          if (active) setProgress({ done, total });
        },
      })
        .then((pages) => {
          if (!active) return;
          setOutput({ request: renderRequest, pages });
          setProgress(null);
        })
        .catch((err) => {
          if (!active) return;
          setProgress(null);
          setError(err instanceof Error ? err.message : "PDF rendering failed");
        });
    }, 90);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pdfBytes, targetPages, dpi, format, quality, renderRequest]);

  const handleGenerateSample = async () => {
    try {
      const sample = await generateSamplePdfFile();
      await loadPdfFile(sample);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Sample creation failed", "warn");
    }
  };

  const activeExt =
    OUTPUT_FORMATS.find((f) => f.mime === format)?.ext ?? "png";

  const handleDownloadSingle = (page: RenderedPdfPage) => {
    const stem = pdfFile?.name.replace(/\.pdf$/i, "") || "document";
    const filename = `${stem}-page-${page.pageNumber}.${activeExt}`;
    downloadBlob(page.blob, filename);
    notify(`Exported ${filename}`, "success");
  };

  const handleDownloadZip = async () => {
    if (rendered.length === 0) return;
    const stem = pdfFile?.name.replace(/\.pdf$/i, "") || "document";
    const entries: Record<string, Uint8Array> = {};
    for (const page of rendered) {
      const name = `${stem}-page-${String(page.pageNumber).padStart(2, "0")}.${activeExt}`;
      entries[name] = new Uint8Array(await page.blob.arrayBuffer());
    }
    const zipped = zipSync(entries, { level: 6 });
    const copy = new Uint8Array(zipped.byteLength);
    copy.set(zipped);
    downloadBlob(
      new Blob([copy], { type: "application/zip" }),
      `${stem}-pages.zip`
    );
    notify(`Packed ${rendered.length} pages into ZIP`, "success");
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
          if (f) void loadPdfFile(f);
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
            <span>Choose PDF</span>
          </button>

          <button
            type="button"
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample PDF</span>
          </button>

          {pdfFile && (
            <button
              type="button"
              onClick={() => {
                setPdfFile(null);
                setPdfBytes(null);
                setSummary(null);
                loadId.current++;
                setOutput(null);
                setProgress(null);
                setError(null);
                onClearStagedInput();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={rendered.length === 0 || progress !== null}
          onClick={() =>
            rendered.length === 1
              ? handleDownloadSingle(rendered[0])
              : void handleDownloadZip()
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {rendered.length > 1 ? <Archive className="size-3.5" /> : <Download className="size-3.5" />}
          <span>
            {rendered.length > 1
              ? `Download ZIP (${rendered.length})`
              : rendered.length === 1
                ? `Download .${activeExt}`
                : "Export Images"}
          </span>
        </button>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={320}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files[0];
            if (dropped) void loadPdfFile(dropped);
          }}
          className={`space-y-4 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {(selection.error || error) && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
              <AlertCircle className="size-4 shrink-0" />
              <span role="alert">{selection.error || error}</span>
            </div>
          )}

          {!pdfFile ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <FileImage className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop a PDF document to render pages as crisp images
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Powered offline by PDF.js + Canvas. Export individual pages or pack the selection into a ZIP archive.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  Select PDF
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateSample()}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Try Sample PDF
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {pdfFile.name} ({summary?.pageCount ?? 0} total pages)
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                  {progress && !selection.error
                    ? `Rendering ${progress.done}/${progress.total} at ${dpi} DPI…`
                    : `${rendered.length} pages rendered · ${dpi} DPI`}
                </span>
              </div>

              {summary && pdfBytes && <fieldset>
                <legend className="mb-2 text-sm font-semibold">Choose pages to export</legend>
                <div className="grid max-h-64 grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-2 overflow-auto p-1">
                  {summary.pages.map(({ pageNumber }) => {
                    const checked = selectedPages.has(pageNumber);
                    return <label key={pageNumber} className={"cursor-pointer rounded-xl border p-1 text-xs " +
                      (checked ? "border-[var(--accent)]" : "border-[var(--border-subtle)] opacity-70")}>
                      <PagePreview bytes={pdfBytes} page={pageNumber} />
                      <span className="flex items-center gap-2 p-2">
                        <input type="checkbox" checked={checked} className="accent-[var(--accent)]"
                          onChange={() => {
                            const next = checked ? targetPages.filter(n => n !== pageNumber) : [...targetPages, pageNumber];
                            setRangeText(next.join(", "));
                          }} />
                        Page {pageNumber}
                      </span>
                    </label>;
                  })}
                </div>
              </fieldset>}
              <div className="grid gap-4 sm:grid-cols-2">
                {rendered.map((page) => (
                  <div
                    key={page.pageNumber}
                    className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                  >
                    <BitmapPreviewCanvas
                      source={page.blob}
                      label={`PDF Page ${page.pageNumber} preview`}
                      className="max-h-[260px] w-full rounded-xl border border-[var(--border-subtle)] bg-white object-contain"
                    />
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                        Page {page.pageNumber} · {page.widthPx}×{page.heightPx} ·{" "}
                        {formatBytes(page.blob.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(page)}
                        aria-label={`Save page ${page.pageNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                      >
                        <Download className="size-3" />
                        <span>.{activeExt}</span>
                      </button>
                    </div>
                    <ToolChainBar currentSlug="pdf-to-images" file={() => new File(
                      [page.blob], `page-${page.pageNumber}.${activeExt}`, { type: page.blob.type }
                    )} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <label
              htmlFor="pdf-page-range"
              className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Page Range
            </label>
            <input
              id="pdf-page-range"
              type="text"
              aria-invalid={!!selection.error}
              value={rangeText ?? ""}
              onChange={(e) => setRangeText(e.target.value)}
              placeholder={summary ? `1-${summary.pageCount} (all pages)` : "e.g. 1-3, 5"}
              className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            {summary && rangeText !== null && (
              <button type="button" onClick={() => setRangeText(null)}
                className="mt-2 text-xs font-semibold text-[var(--accent)]">Use all pages</button>
            )}
            {summary && !selection.error && (
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Rendering {targetPages.length} of {summary.pageCount} pages:{" "}
                {targetPages.slice(0, 6).join(", ")}
                {targetPages.length > 6 ? "…" : ""}
              </p>
            )}
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Render Scale (DPI)
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[72, 150, 220, 300].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDpi(val)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                    dpi === val
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Image Format
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {OUTPUT_FORMATS.map((fmt) => (
                <button
                  key={fmt.mime}
                  type="button"
                  onClick={() => setFormat(fmt.mime)}
                  className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                    format === fmt.mime
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="pdf-img-quality" className="font-semibold text-[var(--text-primary)]">
                Quality ({quality}%)
              </label>
              <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                {format === "image/png" ? "Lossless" : "Lossy"}
              </span>
            </div>
            <input
              id="pdf-img-quality"
              type="range"
              min={20}
              max={100}
              disabled={format === "image/png"}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)] disabled:opacity-40"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
