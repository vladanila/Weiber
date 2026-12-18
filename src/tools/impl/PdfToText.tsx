"use client";

import { StudioLink } from "@/components/StudioLink";
import { Metric } from "@/components/StudioFields";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  Copy,
  Download,
  FileUp,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { copyToClipboard, downloadBlob, downloadText } from "@/lib/browser";
import {
  extractPdfTextByPage, rasterizePdfPages, resolvePageSelection,
  type PdfPageTextResult,
} from "@/lib/pdfRasterTools";
import { usePdfSource } from "@/lib/usePdfSource";
import type { ToolComponentProps } from "@/tools/types";

export default function PdfToText({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [pages, setPages] = useState<PdfPageTextResult[]>([]);
  const [outputFormat, setOutputFormat] = useState<"txt" | "md" | "docx">("txt");
  const [range, setRange] = useState("");
  const [originals, setOriginals] = useState(false);
  const [writing, setWriting] = useState(false);
  const word = outputFormat === "docx";
  const selection = useMemo(() => resolvePageSelection(range.trim() || null, pages.length), [range, pages.length]);
  const [includeHeaders, setIncludeHeaders] = useState(true);
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoaded = useCallback(
    async (nextBytes: Uint8Array, nextFile: File) => {
      setPages([]);
      setRange("");
      const extracted = await extractPdfTextByPage(nextBytes, (done, total) => {
        setProgress({ done, total });
      }).finally(() => setProgress(null));
      setPages(extracted);
      notify(
        `Extracted text from ${extracted.length} ${extracted.length === 1 ? "page" : "pages"}`,
        "success"
      );
      void nextFile;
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
      setPages([]);
      setRange("");
      setQuery("");
      setProgress(null);
    },
  });

  const combinedText = useMemo(() => {
    if (pages.length === 0) return "";
    return pages
      .map((p) => {
        const body = p.text || "";
        if (!includeHeaders) return body;
        return outputFormat === "md"
          ? `## Page ${p.pageNumber}\n\n${body}`
          : `=== Page ${p.pageNumber} ===\n\n${body}`;
      })
      .join("\n\n")
      .trim();
  }, [pages, includeHeaders, outputFormat]);

  const totalWords = useMemo(
    () => pages.reduce((acc, p) => acc + p.wordCount, 0),
    [pages]
  );

  const visiblePages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter((p) => p.text.toLowerCase().includes(q));
  }, [pages, query]);

  const handleCopyAll = async () => {
    if (!combinedText) return;
    const ok = await copyToClipboard(combinedText);
    notify(
      ok ? "Copied extracted text to clipboard" : "Clipboard unavailable",
      ok ? "success" : "warn"
    );
  };

  const handleDownload = async () => {
    if (!pdf.file || pdf.busy || writing) return;
    if (word && pdf.bytes) {
      setWriting(true);
      try {
        const chosen = selection.pages.map(n => pages[n - 1]);
        const pageNumbers = chosen.filter(p => originals || !p.text.trim()).map(p => p.pageNumber);
        const { wordDocument } = await import("@/lib/pdfWord");
        const previews = pageNumbers.length ? await rasterizePdfPages(pdf.bytes, {
          pageNumbers, dpi: 110, format: "image/jpeg", quality: 85,
        }) : [];
        const blob = await wordDocument(chosen, includeHeaders, previews);
        downloadBlob(blob, (pdf.file.name.replace(/\.pdf$/i, "") || "document") + ".docx");
        notify("Word document ready", "success");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Could not create Word document", "warn");
      } finally {
        setWriting(false);
      }
      return;
    }
    if (!combinedText || word) return;
    const stem = pdf.file.name.replace(/\.pdf$/i, "") || "extracted";
    downloadText(
      combinedText,
      `${stem}.${outputFormat}`,
      outputFormat === "md" ? "text/markdown" : "text/plain"
    );
    notify(`Downloaded ${stem}.${outputFormat}`, "success");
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

          {pages.length > 0 && (
            <button
              type="button"
              aria-label="Clear" title="Clear PDF" onClick={pdf.clear}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!combinedText || pdf.busy}
            onClick={() => void handleCopyAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <Copy className="size-3.5" />
            <span>Copy all</span>
          </button>
          <button
            type="button"
            disabled={writing || pdf.busy || (word ? !selection.pages.length : !combinedText)}
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>{writing ? "Creating Word file…" : "Download ." + outputFormat}</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={280}>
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

          {pages.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                {progress
                  ? `Reading page ${progress.done} of ${progress.total}…`
                  : "Drop a PDF to convert it"}
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Export editable Word pages, plain text or Markdown.
              </p>
              {progress && <progress className="wb-progress" aria-label="Reading PDF" max={progress.total} value={progress.done}/>}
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
              {visiblePages.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-8 text-center text-xs text-[var(--text-muted)]">
                  No pages matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                visiblePages.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                          Page {p.pageNumber}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {p.wordCount} words · {p.charCount} chars
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void copyToClipboard(p.text).then((ok) =>
                            notify(
                              ok
                                ? `Copied Page ${p.pageNumber}`
                                : "Clipboard unavailable",
                              ok ? "success" : "warn"
                            )
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Copy className="size-3" />
                        Copy
                      </button>
                    </div>
                    <pre className="max-h-56 overflow-auto whitespace-pre-wrap font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-secondary)]">
                      {p.text || "(Empty or image-only page)"}
                    </pre>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Controls Rail */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Pages</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                <Metric value={pages.length} />
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Total words</p>
              <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                <Metric value={totalWords} />
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="pdf-text-filter"
              className="block font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Filter pages
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="pdf-text-filter"
                type="text"
                disabled={pages.length === 0}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Match text…"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Export format
            </p>
            <div role="group" aria-label="Export format" className="wb-formats" data-choices="3">
              {(["txt", "md", "docx"] as const).map((fmt) => (
                <button
                  key={fmt}
                  aria-pressed={outputFormat === fmt}
                  type="button"
                  onClick={() => setOutputFormat(fmt)}
                >
                  {fmt === "docx" ? "Word" : fmt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {word && <div className="space-y-3 text-xs">
            <label className="block font-semibold">Word pages
              <input placeholder="All pages or 1, 3-5" value={range} onChange={e => setRange(e.target.value)}
                disabled={!pages.length} aria-invalid={!!pages.length && !!selection.error}
                className="mt-2 block w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2"/>
            </label>
            {!!pages.length && selection.error && <p role="alert" className="text-[var(--rose)]">{selection.error}</p>}
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={originals} onChange={e => setOriginals(e.target.checked)}/>
              Include original page images
            </label>
            <p className="leading-relaxed text-[var(--text-secondary)]">
              Selectable text becomes editable. Scans stay as images. Complex layouts may change.
              Include page images to keep illustrations alongside the text.{" "}
              <StudioLink className="wb-textlink" href="/tools/pdf-ocr/">Read scanned pages with OCR</StudioLink>
            </p>
          </div>}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs">
            <span className="font-medium text-[var(--text-primary)]">
              Include page headers
            </span>
            <input
              type="checkbox"
              checked={includeHeaders}
              onChange={(e) => setIncludeHeaders(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
          </label>
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {pdf.file
            ? `${pdf.file.name} (${formatBytes(pdf.file.size)}) · ${totalWords} words`
            : "Ready to extract PDF text"}
        </span>
        <span className="text-[var(--text-muted)]">
          Extracted locally via PDF.js · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
