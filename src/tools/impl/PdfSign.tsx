"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  FileUp,
  ImagePlus,
  PenTool,
  Sparkles,
  Trash2,
  Type,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  inspectPdfWithPdfJs,
  rasterizePdfPages,
  type PdfInspectionSummary,
  type RenderedPdfPage,
} from "@/lib/pdfRasterTools";
import {
  stampSignaturesOnPdf,
  type PdfSignaturePlacement,
} from "@/lib/pdfTools";
import { usePdfSource } from "@/lib/usePdfSource";
import type { ToolComponentProps } from "@/tools/types";

interface PlacedSignature extends PdfSignaturePlacement {
  previewDataUrl: string;
}
interface SignatureAsset {
  pngBytes: Uint8Array;
  dataUrl: string;
  aspectRatio: number;
}

const INK_COLORS = [
  { id: "ink", label: "Black Ink", hex: "#111827" },
  { id: "navy", label: "Royal Blue", hex: "#1d4ed8" },
  { id: "teal", label: "Deep Teal", hex: "#0f766e" },
] as const;

const TYPE_STYLES = [
  { id: "script", label: "Signature Script", font: "italic 56px Georgia, serif" },
  { id: "formal", label: "Classic Serif", font: "600 italic 48px 'Times New Roman', serif" },
  { id: "clean", label: "Modern Clean", font: "600 44px sans-serif" },
] as const;

function renderTypedSignature(
  text: string,
  color: string,
  fontSpec: string
): SignatureAsset | null {
  const clean = text.trim();
  if (!clean || typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  ctx.font = fontSpec;
  ctx.textBaseline = "middle";
  ctx.fillText(clean, 24, 92, 512);

  const dataUrl = canvas.toDataURL("image/png");
  const bin = atob(dataUrl.split(",")[1] ?? "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return {
    pngBytes: bytes,
    dataUrl,
    aspectRatio: canvas.width / canvas.height,
  };
}

export default function PdfSign({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [summary, setSummary] = useState<PdfInspectionSummary | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [pagePreview, setPagePreview] = useState<RenderedPdfPage | null>(null);

  const [sigTab, setSigTab] = useState<"draw" | "type" | "upload">("type");
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].hex);
  const [typedText, setTypedText] = useState("Geetartha Sarma");
  const [typeStyle, setTypeStyle] = useState<(typeof TYPE_STYLES)[number]["id"]>("script");
  const [customSignature, setCustomSignature] = useState<SignatureAsset | null>(null);

  const [widthPct, setWidthPct] = useState(26);
  const [placements, setPlacements] = useState<PlacedSignature[]>([]);
  const [hasDrawnInk, setHasDrawnInk] = useState(false);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const sigUploadRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleLoaded = useCallback(
    async (nextBytes: Uint8Array, nextFile: File) => {
      const info = await inspectPdfWithPdfJs(nextBytes);
      setSummary(info);
      setActivePage(1);
      setPagePreview(null);
      setPlacements([]);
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
      setSummary(null);
      setPagePreview(null);
      setPlacements([]);
      setActivePage(1);
    },
  });

  useEffect(() => {
    if (!pdf.bytes || !summary) return;
    let cancelled = false;
    void rasterizePdfPages(pdf.bytes, {
      pageNumbers: [activePage],
      dpi: 132,
      format: "image/png",
      quality: 100,
    })
      .then((res) => {
        if (!cancelled && res[0]) setPagePreview(res[0]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pdf.bytes, summary, activePage]);

  const activeSignature = useMemo<SignatureAsset | null>(() => {
    if (sigTab === "type") {
      const style = TYPE_STYLES.find((s) => s.id === typeStyle) ?? TYPE_STYLES[0];
      return renderTypedSignature(typedText, inkColor, style.font);
    }
    return customSignature;
  }, [sigTab, typedText, inkColor, typeStyle, customSignature]);

  const commitDrawingCanvas = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const bin = atob(dataUrl.split(",")[1] ?? "");
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    setCustomSignature({
      pngBytes: bytes,
      dataUrl,
      aspectRatio: canvas.width / canvas.height,
    });
  }, []);

  const clearDrawingCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawnInk(false);
    if (sigTab === "draw") setCustomSignature(null);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  };

  const handleDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;
    const ctx = drawCanvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    setHasDrawnInk(true);
  };

  const handleDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const nextPt = getCanvasPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(nextPt.x, nextPt.y);
    ctx.stroke();
    lastPtRef.current = nextPt;
  };

  const handleDrawPointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    commitDrawingCanvas();
  };

  const handleUploadSignature = async (imgFile: File) => {
    const bmp = await createImageBitmap(imgFile);
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.drawImage(bmp, 0, 0);
    bmp.close();

    const dataUrl = canvas.toDataURL("image/png");
    const bin = atob(dataUrl.split(",")[1] ?? "");
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    setCustomSignature({
      pngBytes: bytes,
      dataUrl,
      aspectRatio: canvas.width / Math.max(1, canvas.height),
    });
    notify(`Loaded signature image ${imgFile.name}`, "success");
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeSignature || !stageRef.current || !summary) {
      if (!activeSignature) {
        notify("Create or draw a signature first on the right panel", "warn");
      }
      return;
    }
    const rect = stageRef.current.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const clickY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const wFrac = widthPct / 100;
    const pageMeta = summary.pages[activePage - 1];
    const pageAspect = pageMeta
      ? pageMeta.widthPt / Math.max(1, pageMeta.heightPt)
      : 0.77;
    const estHeightPct = (wFrac * pageAspect) / Math.max(0.2, activeSignature.aspectRatio);

    const xPct = Math.max(0.02, Math.min(1 - wFrac - 0.02, clickX - wFrac / 2));
    const yPct = Math.max(0.02, Math.min(1 - estHeightPct - 0.02, clickY - estHeightPct / 2));

    setPlacements((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageNumber: activePage,
        xPct,
        yPct,
        widthPct: wFrac,
        aspectRatio: activeSignature.aspectRatio,
        pngBytes: activeSignature.pngBytes,
        previewDataUrl: activeSignature.dataUrl,
      },
    ]);
    notify(`Placed signature on Page ${activePage}`, "success");
  };

  const handleExport = async () => {
    if (!pdf.bytes || !pdf.file || placements.length === 0) {
      notify("Click the PDF page to place at least one signature first", "warn");
      return;
    }
    pdf.setBusy(true);
    try {
      const signedBytes = await stampSignaturesOnPdf(pdf.bytes, placements);
      const stem = pdf.file.name.replace(/\.pdf$/i, "") || "document";
      downloadBlob(
        new Blob([signedBytes.slice()], { type: "application/pdf" }),
        `${stem}-signed.pdf`
      );
      notify(`Exported ${stem}-signed.pdf`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Signing failed", "warn");
    } finally {
      pdf.setBusy(false);
    }
  };

  const pagePlacements = useMemo(
    () => placements.filter((p) => p.pageNumber === activePage),
    [placements, activePage]
  );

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
      <input
        ref={sigUploadRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleUploadSignature(f);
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

          {summary && (
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded-lg p-1 text-[var(--text-secondary)] disabled:opacity-35"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="px-2 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                Page {activePage}/{summary.pageCount}
              </span>
              <button
                type="button"
                disabled={activePage >= summary.pageCount}
                onClick={() =>
                  setActivePage((p) => Math.min(summary.pageCount, p + 1))
                }
                aria-label="Next page"
                className="rounded-lg p-1 text-[var(--text-secondary)] disabled:opacity-35"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          )}

          {summary && (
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

        <button
          type="button"
          disabled={!summary || placements.length === 0 || pdf.busy}
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Export Signed PDF ({placements.length})</span>
        </button>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={330}>
        <div
          {...pdf.dragHandlers}
          className={`min-h-[420px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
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
                Drop a PDF document to sign locally
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Draw a signature, type your name, or upload a PNG signature, then click anywhere on the page to stamp it right into the PDF.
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
            <div className="space-y-3">
              <p className="text-center text-xs text-[var(--text-muted)]">
                Click anywhere on Page {activePage} to place your active signature.
              </p>

              <div className="flex justify-center">
                <div
                  ref={stageRef}
                  onClick={handleStageClick}
                  className="relative inline-block cursor-crosshair overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white shadow-sm select-none"
                >
                  {pagePreview ? (
                    <BitmapPreviewCanvas
                      source={pagePreview.blob}
                      label={`PDF Page ${activePage} signing stage`}
                      className="block max-h-[560px] w-auto max-w-full"
                    />
                  ) : (
                    <div className="flex h-96 w-72 items-center justify-center text-xs text-[var(--text-muted)]">
                      Rendering Page {activePage}…
                    </div>
                  )}

                  {pagePlacements.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        left: `${p.xPct * 100}%`,
                        top: `${p.yPct * 100}%`,
                        width: `${p.widthPct * 100}%`,
                      }}
                      className="pointer-events-none absolute border border-dashed border-[var(--accent)] bg-[var(--accent)]/5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.previewDataUrl}
                        alt="Placed signature"
                        className="block h-auto w-full"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Signature Designer Rail */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Create Signature
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
              {(
                [
                  { id: "type", label: "Type", icon: Type },
                  { id: "draw", label: "Draw", icon: PenTool },
                  { id: "upload", label: "Upload", icon: ImagePlus },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSigTab(tab.id)}
                    className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium transition ${
                      sigTab === tab.id
                        ? "bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ink color swatches */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Ink Color
            </span>
            <div className="flex items-center gap-2">
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  onClick={() => setInkColor(c.hex)}
                  className="flex size-6 items-center justify-center rounded-full border border-[var(--border-strong)]"
                  style={{ backgroundColor: c.hex }}
                >
                  {inkColor === c.hex && <Check className="size-3 text-white" />}
                </button>
              ))}
            </div>
          </div>

          {sigTab === "type" && (
            <div className="space-y-3">
              <input
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Type your signature…"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-1.5">
                {TYPE_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setTypeStyle(st.id)}
                    className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      typeStyle === st.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {st.label.split(" ")[0]}
                  </button>
                ))}
              </div>
              {activeSignature && (
                <div className="flex h-20 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeSignature.dataUrl}
                    alt="Typed signature preview"
                    className="max-h-full w-auto"
                  />
                </div>
              )}
            </div>
          )}

          {sigTab === "draw" && (
            <div className="space-y-2">
              <canvas
                ref={drawCanvasRef}
                width={520}
                height={180}
                onPointerDown={handleDrawPointerDown}
                onPointerMove={handleDrawPointerMove}
                onPointerUp={handleDrawPointerUp}
                onPointerLeave={handleDrawPointerUp}
                className="h-32 w-full touch-none rounded-xl border border-[var(--border-strong)] bg-white cursor-crosshair"
              />
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-muted)]">
                  {hasDrawnInk ? "Ready to click-place" : "Draw inside the white box"}
                </span>
                <button
                  type="button"
                  onClick={clearDrawingCanvas}
                  className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)] hover:text-[var(--rose)]"
                >
                  <Eraser className="size-3" />
                  Clear Ink
                </button>
              </div>
            </div>
          )}

          {sigTab === "upload" && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => sigUploadRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] py-5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <ImagePlus className="size-4 text-[var(--accent)]" />
                Choose PNG / Stamp Image
              </button>
              {customSignature && (
                <div className="flex h-20 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customSignature.dataUrl}
                    alt="Uploaded signature preview"
                    className="max-h-full w-auto"
                  />
                </div>
              )}
            </div>
          )}

          {/* Size Slider + Stamp List */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                Stamp Width
              </span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                {widthPct}%
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={50}
              value={widthPct}
              onChange={(e) => setWidthPct(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          {placements.length > 0 && (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Placed ({placements.length})
                </span>
                <button
                  type="button"
                  onClick={() => setPlacements([])}
                  className="text-[var(--text-muted)] hover:text-[var(--rose)]"
                >
                  Clear all
                </button>
              </div>
              <div className="max-h-36 space-y-1.5 overflow-y-auto">
                {placements.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="text-[var(--text-secondary)]">
                      #{idx + 1} · Page {p.pageNumber} ({Math.round(p.widthPct * 100)}%)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlacements((prev) =>
                          prev.filter((item) => item.id !== p.id)
                        )
                      }
                      aria-label={`Remove stamp ${idx + 1}`}
                      className="text-[var(--text-muted)] hover:text-[var(--rose)]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {pdf.file
            ? `${pdf.file.name} (${formatBytes(pdf.file.size)}) · ${placements.length} placed`
            : "Ready to sign PDF locally"}
        </span>
        <span className="text-[var(--text-muted)]">
          Embedded locally via pdf-lib · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
