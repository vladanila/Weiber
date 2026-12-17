"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  Search,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import {
  extractPdfTextByPage,
  inspectPdfWithPdfJs,
  rasterizePdfPages,
  type PdfInspectionSummary,
  type PdfPageTextResult,
  type RenderedPdfPage,
} from "@/lib/pdfRasterTools";
import { usePdfSource } from "@/lib/usePdfSource";
import type { ToolComponentProps } from "@/tools/types";

const ZOOM_STEPS = [75, 100, 125, 150, 200] as const;

export default function PdfViewer({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [summary, setSummary] = useState<PdfInspectionSummary | null>(null);
  const [pagesText, setPagesText] = useState<PdfPageTextResult[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState<number>(125);
  const [renderedPage, setRenderedPage] = useState<RenderedPdfPage | null>(null);
  const [miniatures, setMiniatures] = useState<{ source: Uint8Array; pages: RenderedPdfPage[] }>();
  const [searchQuery, setSearchQuery] = useState("");
  const [showTextLayer, setShowTextLayer] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoaded = useCallback(
    async (nextBytes: Uint8Array, nextFile: File) => {
      const info = await inspectPdfWithPdfJs(nextBytes);
      setSummary(info);
      setCurrentPage(1);
      setRenderedPage(null);
      setSearchQuery("");
      notify(`Opened ${nextFile.name} (${info.pageCount} pages)`, "success");
      const textPages = await extractPdfTextByPage(nextBytes);
      setPagesText(textPages);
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
      setMiniatures(undefined);
      setSummary(null);
      setPagesText([]);
      setRenderedPage(null);
      setCurrentPage(1);
      setSearchQuery("");
    },
  });

  // Each navigation group has its own small set of thumbnails.
  const firstPage = Math.floor((currentPage - 1) / 6) * 6 + 1;
  useEffect(() => {
    const source = pdf.bytes;
    if (!source || !summary) return;
    let live = true;
    const pageNumbers = summary.pages.slice(firstPage - 1, firstPage + 5).map(page => page.pageNumber);
    const timer = window.setTimeout(() => {
      void rasterizePdfPages(source, { pageNumbers, dpi: 16, format: "image/jpeg", quality: 75 })
        .then(pages => { if (live) setMiniatures({ source, pages }); })
        .catch(() => { /* Numbered links remain available. */ });
    }, 180);
    return () => { live = false; window.clearTimeout(timer); };
  }, [pdf.bytes, summary, firstPage]);

  useEffect(() => {
    if (!pdf.bytes || !summary) return;
    let cancelled = false;
    const renderDpi = Math.round(96 * (zoom / 100));

    void rasterizePdfPages(pdf.bytes, {
      pageNumbers: [currentPage],
      dpi: renderDpi,
      format: "image/png",
      quality: 100,
    })
      .then((res) => {
        if (!cancelled && res[0]) setRenderedPage(res[0]);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [pdf.bytes, summary, currentPage, zoom]);

  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return pagesText
      .map((p) => {
        const lower = p.text.toLowerCase();
        let count = 0;
        let idx = lower.indexOf(q);
        while (idx !== -1) {
          count++;
          idx = lower.indexOf(q, idx + q.length);
        }
        return { pageNumber: p.pageNumber, count };
      })
      .filter((hit) => hit.count > 0);
  }, [pagesText, searchQuery]);

  const currentTextObj = useMemo(
    () => pagesText.find((p) => p.pageNumber === currentPage) ?? null,
    [pagesText, currentPage]
  );

  const stepZoom = (delta: -1 | 1) => {
    const idx = ZOOM_STEPS.findIndex((z) => z >= zoom);
    const base = idx === -1 ? 2 : idx;
    const nextIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, base + delta));
    setZoom(ZOOM_STEPS[nextIdx]);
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
            <span>Open PDF</span>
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

          {summary && (
            <button
              type="button"
              onClick={pdf.clear}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Close</span>
            </button>
          )}
        </div>

        {summary && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Page Pager */}
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-2 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                {currentPage} / {summary.pageCount}
              </span>
              <button
                type="button"
                disabled={currentPage >= summary.pageCount}
                onClick={() =>
                  setCurrentPage((p) => Math.min(summary.pageCount, p + 1))
                }
                aria-label="Next page"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            {/* Zoom */}
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                disabled={zoom <= ZOOM_STEPS[0]}
                onClick={() => stepZoom(-1)}
                aria-label="Zoom out"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35"
              >
                <ZoomOut className="size-4" />
              </button>
              <span className="w-12 text-center font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                {zoom}%
              </span>
              <button
                type="button"
                disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                onClick={() => stepZoom(1)}
                aria-label="Zoom in"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35"
              >
                <ZoomIn className="size-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTextLayer((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                showTextLayer
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              <FileText className="size-3.5" />
              <span>Page Text</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={260} left>
        {/* Sidebar: Search + Page List */}
        <aside className="space-y-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 lg:border-b-0 lg:border-r">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              disabled={!summary}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inside PDF…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
            />
          </div>

          {searchQuery.trim() && summary && (
            <div className="space-y-1.5">
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Matches ({searchHits.reduce((acc, h) => acc + h.count, 0)})
              </p>
              {searchHits.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No matching text found.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {searchHits.map((hit) => (
                    <button
                      key={hit.pageNumber}
                      type="button"
                      onClick={() => setCurrentPage(hit.pageNumber)}
                      className={`rounded-lg border px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] transition ${
                        hit.pageNumber === currentPage
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] font-bold text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      p.{hit.pageNumber} ({hit.count})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {summary ? (
            <div className="space-y-1.5">
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Pages ({summary.pageCount})
              </p>
              <div className="max-h-[380px] space-y-1 overflow-y-auto pr-1">
                {summary.pages.map((p) => (
                  <button
                    key={p.pageNumber}
                    aria-current={p.pageNumber === currentPage ? "page" : undefined}
                    type="button"
                    onClick={() => setCurrentPage(p.pageNumber)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                      p.pageNumber === currentPage
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]"
                        : "border-transparent bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] hover:border-[var(--border-subtle)]"
                    }`}
                  >
                    {miniatures && miniatures.source === pdf.bytes && p.pageNumber >= firstPage && p.pageNumber < firstPage + 6 &&
                      <BitmapPreviewCanvas source={miniatures.pages.find(img => img.pageNumber === p.pageNumber)?.blob ?? null}
                        label={"Preview page " + p.pageNumber} className="mr-2 h-12 w-9 shrink-0 rounded-sm bg-white object-contain shadow-sm" />}
                    <span>Page {p.pageNumber}</span>
                    <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-muted)]">
                      {p.widthPt}×{p.heightPt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Open a PDF to browse pages privately, zoom up to 200%, and search text across every page.
            </p>
          )}
        </aside>

        {/* Page Stage */}
        <div
          {...pdf.dragHandlers}
          className={`min-h-[420px] p-5 sm:p-6 ${
            pdf.isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {pdf.error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{pdf.error}</span>
            </div>
          )}

          {!summary ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop a PDF document to view privately
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Read multi-page PDFs locally with zoom controls and full-text search via PDF.js. Zero server uploads.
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
              <div className="flex justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
                {renderedPage ? (
                  <BitmapPreviewCanvas
                    source={renderedPage.blob}
                    label={`PDF page ${currentPage}`}
                    className="max-h-[620px] w-auto rounded-lg border border-[var(--border-subtle)] bg-white shadow-sm"
                  />
                ) : (
                  <div className="py-24 text-xs text-[var(--text-muted)]">
                    Rendering page {currentPage}…
                  </div>
                )}
              </div>

              {showTextLayer && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Extracted Text — Page {currentPage}
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                      {currentTextObj?.wordCount ?? 0} words
                    </span>
                  </div>
                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentTextObj?.text || "(No selectable text on this page)"}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {pdf.file && summary
            ? `${pdf.file.name} · ${formatBytes(pdf.file.size)} · Page ${currentPage}/${summary.pageCount}`
            : "Ready for local PDF viewing"}
        </span>
        <span className="text-[var(--text-muted)]">
          Rendered locally via PDF.js · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
