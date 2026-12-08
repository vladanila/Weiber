"use client";

import {
  AlertCircle,
  Download,
  EyeOff,
  FileUp,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  inspectPdfWithPdfJs,
  rasterizePdfPages,
  redactAndFlattenPdf,
  type PdfInspectionSummary,
  type RedactionBox,
  type RenderedPdfPage,
} from "@/lib/pdfRasterTools";
import { generateSamplePdfFile } from "@/lib/pdfTools";
import type { ToolComponentProps } from "@/tools/types";

const REDACTION_COLORS = [
  { id: "black", label: "Black Ink", hex: "#000000" },
  { id: "slate", label: "Slate", hex: "#1e293b" },
  { id: "white", label: "Whiteout", hex: "#ffffff" },
];

interface DragDraft {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

export default function PdfRedactor({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [summary, setSummary] = useState<PdfInspectionSummary | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [pagePreview, setPagePreview] = useState<RenderedPdfPage | null>(null);

  const [boxes, setBoxes] = useState<RedactionBox[]>([]);
  const [fillColor, setFillColor] = useState("#000000");
  const [flattenDpi, setFlattenDpi] = useState(150);
  const [stripMetadata, setStripMetadata] = useState(true);
  const [draft, setDraft] = useState<DragDraft | null>(null);

  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const handoffLoadedRef = useRef<string | null>(null);

  const loadPdfFile = useCallback(
    async (file: File) => {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        notify("Please select a .pdf document", "warn");
        return;
      }
      setError(null);
      setBoxes([]);
      setPagePreview(null);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const info = await inspectPdfWithPdfJs(bytes);
        setPdfFile(file);
        setPdfBytes(bytes);
        setSummary(info);
        setActivePage(1);
        onRecordFile(file, tool.slug);
        notify(`Loaded ${file.name} (${info.pageCount} pages)`, "success");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to read PDF");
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
    handoffLoadedRef.current = stagedInput.id;
    const file = stagedInput.file;
    const timer = window.setTimeout(() => {
      onClearStagedInput();
      void loadPdfFile(file);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [loadPdfFile, onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!pdfBytes || !summary) return;
    let active = true;

    const timer = window.setTimeout(() => {
      void rasterizePdfPages(pdfBytes, {
        pageNumbers: [activePage],
        dpi: 130,
        format: "image/png",
        quality: 100,
      })
        .then((pages) => {
          if (active && pages[0]) setPagePreview(pages[0]);
        })
        .catch((err) => {
          if (active) {
            setError(err instanceof Error ? err.message : "Failed to render PDF page");
          }
        });
    }, 40);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pdfBytes, summary, activePage]);

  const handleGenerateSample = async () => {
    try {
      const sample = await generateSamplePdfFile();
      await loadPdfFile(sample);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Sample failed", "warn");
    }
  };

  const toStageCoords = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pagePreview) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toStageCoords(e.clientX, e.clientY);
    setDraft({ startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    const pt = toStageCoords(e.clientX, e.clientY);
    setDraft((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
  };

  const handlePointerUp = () => {
    if (!draft) return;
    const xPct = Math.min(draft.startX, draft.currX);
    const yPct = Math.min(draft.startY, draft.currY);
    const wPct = Math.abs(draft.currX - draft.startX);
    const hPct = Math.abs(draft.currY - draft.startY);
    setDraft(null);
    if (wPct < 0.015 || hPct < 0.015) return;

    setBoxes((prev) => [
      ...prev,
      {
        id: `mask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageNumber: activePage,
        xPct,
        yPct,
        wPct,
        hPct,
      },
    ]);
  };

  const handleAddSampleMask = () => {
    if (!summary) return;
    setBoxes((prev) => [
      ...prev,
      {
        id: `mask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageNumber: activePage,
        xPct: 0.08,
        yPct: 0.14 + ((prev.length % 3) * 0.08),
        wPct: 0.52,
        hPct: 0.07,
      },
    ]);
    notify(`Added redaction box on Page ${activePage}`, "info");
  };

  const handleExportRedacted = async () => {
    if (!pdfBytes || !pdfFile) return;
    setExporting(true);
    setError(null);
    try {
      const outBytes = await redactAndFlattenPdf(pdfBytes, {
        boxes,
        dpi: flattenDpi,
        fillColor,
        stripMetadata,
      });
      const copy = new Uint8Array(outBytes.byteLength);
      copy.set(outBytes);
      const stem = pdfFile.name.replace(/\.pdf$/i, "") || "document";
      const filename = `${stem}-redacted.pdf`;
      downloadBlob(new Blob([copy], { type: "application/pdf" }), filename);
      notify(
        `Flattened ${summary?.pageCount ?? 1} pages & exported ${filename} (${formatBytes(copy.byteLength)})`,
        "success"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Redaction export failed");
    } finally {
      setExporting(false);
    }
  };

  const activeBoxes = boxes.filter((b) => b.pageNumber === activePage);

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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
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

          {summary && (
            <button
              type="button"
              onClick={handleAddSampleMask}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <Plus className="size-3.5 text-[var(--accent)]" />
              <span>Add Mask Box</span>
            </button>
          )}

          {pdfFile && (
            <button
              type="button"
              onClick={() => {
                setPdfFile(null);
                setPdfBytes(null);
                setSummary(null);
                setBoxes([]);
                setPagePreview(null);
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
          disabled={!pdfBytes || exporting}
          onClick={() => void handleExportRedacted()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Download className="size-3.5" />
          <span>{exporting ? "Flattening PDF…" : "Flatten & Export PDF"}</span>
        </button>
      </div>

      {/* Main Split */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const dropped = e.dataTransfer.files[0];
            if (dropped) void loadPdfFile(dropped);
          }}
          className={`space-y-4 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDraggingFile ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!pdfFile ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <EyeOff className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop a PDF document to permanently mask sensitive areas
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Draw redaction boxes over rendered pages. Every page is rasterized and flattened so masked text glyphs are destroyed completely.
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
            <div className="space-y-3">
              {/* Page tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(summary?.pages ?? []).map((p) => {
                    const count = boxes.filter((b) => b.pageNumber === p.pageNumber).length;
                    return (
                      <button
                        key={p.pageNumber}
                        type="button"
                        onClick={() => setActivePage(p.pageNumber)}
                        className={`rounded-xl border px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                          activePage === p.pageNumber
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        Page {p.pageNumber}
                        {count > 0 ? ` (${count})` : ""}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Drag across page to draw a redaction mask
                </span>
              </div>

              {/* Interactive Page Canvas Overlay */}
              {pagePreview && (
                <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div
                    ref={stageRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    style={{
                      aspectRatio: `${pagePreview.widthPx} / ${pagePreview.heightPx}`,
                    }}
                    className="relative w-full max-w-[460px] cursor-crosshair select-none overflow-hidden rounded-lg border border-[var(--border-strong)] shadow-sm touch-none"
                  >
                    <BitmapPreviewCanvas
                      source={pagePreview.blob}
                      label={`PDF Page ${activePage} redaction canvas`}
                      className="block size-full bg-white"
                    />

                    {activeBoxes.map((box) => (
                      <div
                        key={box.id}
                        style={{
                          left: `${box.xPct * 100}%`,
                          top: `${box.yPct * 100}%`,
                          width: `${box.wPct * 100}%`,
                          height: `${box.hPct * 100}%`,
                          backgroundColor: fillColor,
                        }}
                        className="absolute border border-amber-400/70 shadow-sm"
                      />
                    ))}

                    {draft && (
                      <div
                        style={{
                          left: `${Math.min(draft.startX, draft.currX) * 100}%`,
                          top: `${Math.min(draft.startY, draft.currY) * 100}%`,
                          width: `${Math.abs(draft.currX - draft.startX) * 100}%`,
                          height: `${Math.abs(draft.currY - draft.startY) * 100}%`,
                          backgroundColor: fillColor,
                        }}
                        className="absolute border-2 border-dashed border-[var(--accent)] opacity-85"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Redaction Color
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {REDACTION_COLORS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setFillColor(col.hex)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-1.5 text-xs font-medium transition ${
                    fillColor === col.hex
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  <span
                    className="size-3 rounded-full border border-white/25"
                    style={{ backgroundColor: col.hex }}
                  />
                  <span>{col.label.split(" ")[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Flatten DPI
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[120, 150, 220].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFlattenDpi(val)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                    flattenDpi === val
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {val} DPI
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={stripMetadata}
              onChange={(e) => setStripMetadata(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Strip author, title &amp; PDF metadata
          </label>

          {/* Mask list */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                Masks ({boxes.length})
              </span>
              {boxes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBoxes([])}
                  className="text-[11px] text-[var(--rose)] hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {boxes.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No masks placed yet. Drag on the page preview or click &quot;Add Mask Box&quot;.
              </p>
            ) : (
              <div className="max-h-[190px] space-y-1.5 overflow-y-auto">
                {boxes.map((b, i) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => setActivePage(b.pageNumber)}
                      className="truncate font-[family-name:var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      #{i + 1} · P{b.pageNumber} · {Math.round(b.wPct * 100)}×
                      {Math.round(b.hPct * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBoxes((prev) => prev.filter((item) => item.id !== b.id))
                      }
                      aria-label={`Remove mask ${i + 1}`}
                      className="text-[var(--text-muted)] hover:text-[var(--rose)]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" />
            <span>
              Output pages are rasterized via Canvas into pixel layers so underlying text glyphs are permanently destroyed.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
