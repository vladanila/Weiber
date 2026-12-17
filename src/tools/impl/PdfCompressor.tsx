"use client";

import { Level } from "@/components/StudioFields";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { BatchZipControl } from "@/components/BatchZipControl";

import {
  AlertCircle,
  Download,
  FileDown,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { between, useToolSettings } from "@/components/ToolSettings";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  compressPdfViaRaster,
  generateHeavySamplePdfFile,
  rasterizePdfPages,
} from "@/lib/pdfRasterTools";
import type { ToolComponentProps } from "@/tools/types";

const COMPRESSION_PRESETS = [
  { id: "compact", label: "Compact", dpi: 72, quality: 55 },
  { id: "balanced", label: "Balanced", dpi: 110, quality: 72 },
  { id: "clarity", label: "High Clarity", dpi: 150, quality: 84 },
] as const;

export default function PdfCompressor({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);

  const { settings, update, controls } = useToolSettings("pdf-compress", {
    dpi: 110, quality: 72, grayscale: false as boolean,
  }, { dpi: between(60, 220), quality: between(30, 92) });
  const { dpi, quality, grayscale } = settings;
  const request = useMemo(() => ({ pdfBytes, settings }), [pdfBytes, settings]);
  const [output, setCompressedBytes] = useState<{ request: typeof request; bytes: Uint8Array } | null>(null);
  const compressedBytes = output?.request === request ? output.bytes : null;
  const [pageCount, setPageCount] = useState(0);
  const [preview, setPreviewBlob] = useState<{ request: typeof request; blob: Blob | null } | null>(null);
  const previewBlob = preview?.request === request ? preview.blob : null;
  const [generatingSample, setGeneratingSample] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffLoadedRef = useRef<string | null>(null);

  const loadPdfFile = useCallback(
    async (file: File) => {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        notify("Please select a .pdf document", "warn");
        return;
      }
      setError(null);
      setCompressedBytes(null);
      setPreviewBlob(null);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        setPdfFile(file);
        setPdfBytes(bytes);
        onRecordFile(file, tool.slug);
        notify(`Loaded ${file.name} (${formatBytes(file.size)})`, "success");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load PDF");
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
    if (!pdfBytes) return;
    let active = true;

    const timer = window.setTimeout(() => {
      setError(null);
      setProgress({ done: 0, total: 1 });
      void compressPdfViaRaster(pdfBytes, {
        dpi,
        jpegQuality: quality,
        grayscale,
        onProgress: (done, total) => {
          if (active) setProgress({ done, total });
        },
      })
        .then(async (res) => {
          if (!active) return;
          setCompressedBytes({ request, bytes: res.bytes });
          setPageCount(res.pageCount);
          const previews = await rasterizePdfPages(res.bytes, {
            pageNumbers: [1],
            dpi: 96,
            format: "image/png",
            quality: 100,
          });
          if (!active) return;
          setPreviewBlob({ request, blob: previews[0]?.blob ?? null });
          setProgress(null);
        })
        .catch((err) => {
          if (!active) return;
          setProgress(null);
          setError(err instanceof Error ? err.message : "PDF compression failed");
        });
    }, 100);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pdfBytes, dpi, quality, grayscale, request]);

  const handleGenerateSample = async () => {
    setGeneratingSample(true);
    setError(null);
    try {
      const sample = await generateHeavySamplePdfFile();
      await loadPdfFile(sample);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sample creation failed");
    } finally {
      setGeneratingSample(false);
    }
  };

  const handleDownload = () => {
    if (!compressedBytes || !pdfFile) return;
    const copy = new Uint8Array(compressedBytes.byteLength);
    copy.set(compressedBytes);
    const stem = pdfFile.name.replace(/\.pdf$/i, "") || "document";
    const filename = `${stem}-compressed.pdf`;
    downloadBlob(new Blob([copy], { type: "application/pdf" }), filename);
    notify(`Exported ${filename} (${formatBytes(copy.byteLength)})`, "success");
  };

  const savingsPct =
    pdfFile && compressedBytes
      ? Math.round((1 - compressedBytes.byteLength / Math.max(1, pdfFile.size)) * 100)
      : null;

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
            disabled={generatingSample}
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>{generatingSample ? "Building Sample…" : "Sample PDF"}</span>
          </button>

          {pdfFile && (
            <button
              type="button"
              onClick={() => {
                setPdfFile(null);
                setPdfBytes(null);
                setCompressedBytes(null);
                setPreviewBlob(null);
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
          disabled={!compressedBytes || progress !== null}
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Download className="size-3.5" />
          <span>Download Compressed PDF</span>
        </button>
      </div>

      {controls}
      {compressedBytes && pdfFile && <ToolChainBar currentSlug="pdf-compress" file={() =>
        new File([compressedBytes.slice()], pdfFile.name.replace(/\.pdf$/i, "") + "-compressed.pdf", { type: "application/pdf" })} />}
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
          className={`space-y-5 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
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
              <FileDown className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop a heavy scanned or image-rich PDF to shrink locally
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Downsamples PDF pages at controlled DPI and JPEG quality, then repacks cleanly using pdf-lib object streams.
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
                  disabled={generatingSample}
                  onClick={() => void handleGenerateSample()}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
                >
                  {generatingSample ? "Building Sample…" : "Try Sample PDF"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Size Comparison Cards */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Original PDF
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--text-primary)]">
                    {formatBytes(pdfFile.size)}
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Compressed PDF
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-mono)] text-xl font-bold text-[var(--accent)]">
                    {compressedBytes
                      ? formatBytes(compressedBytes.byteLength)
                      : "Compressing…"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Footprint Change
                  </p>
                  <p
                    className={`mt-1 font-[family-name:var(--font-mono)] text-xl font-bold ${
                      savingsPct !== null && savingsPct > 0
                        ? "text-[var(--emerald)]"
                        : "text-[var(--amber)]"
                    }`}
                  >
                    {savingsPct !== null
                      ? savingsPct >= 0
                        ? `-${savingsPct}% saved`
                        : `+${Math.abs(savingsPct)}% larger`
                      : "—"}
                  </p>
                </div>
              </div>

              {savingsPct !== null && savingsPct < 0 && (
                <p className="text-xs text-[var(--amber)]">
                  This source PDF is lightweight vector text, so rasterizing pages increases size compared to pure vector glyphs.
                </p>
              )}

              {previewBlob && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Page 1 Output Preview ({pageCount} pages total)
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                      {dpi} DPI · JPEG {quality}% {grayscale ? "· Grayscale" : ""}
                    </span>
                  </div>
                  <BitmapPreviewCanvas
                    source={previewBlob}
                    label="Compressed PDF page 1 preview"
                    className="max-h-[320px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Compression Preset
            </p>
            <div className="mt-2 grid gap-1.5">
              {COMPRESSION_PRESETS.map((preset) => {
                const active = dpi === preset.dpi && quality === preset.quality;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      update({ dpi: preset.dpi, quality: preset.quality });
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span className="font-[family-name:var(--font-mono)] text-[11px]">
                      {preset.dpi} DPI · {preset.quality}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="pdf-compress-dpi"
              className="flex justify-between text-xs font-semibold text-[var(--text-primary)]"
            >
              <span>Target DPI ({dpi})</span>
            </label>
            <Level
              id="pdf-compress-dpi"
              type="range"
              min={60}
              max={220}
              step={10}
              value={dpi}
              onChange={(e) => update({ dpi: Number(e.target.value) }, "dpi")}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="pdf-compress-quality"
              className="flex justify-between text-xs font-semibold text-[var(--text-primary)]"
            >
              <span>JPEG Quality ({quality}%)</span>
            </label>
            <Level
              id="pdf-compress-quality"
              type="range"
              min={30}
              max={92}
              value={quality}
              onChange={(e) => update({ quality: Number(e.target.value) }, "quality")}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={grayscale}
              onChange={(e) => update({ grayscale: e.target.checked })}
              className="accent-[var(--accent)]"
            />
            Convert pages to grayscale
          </label>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            {progress
              ? `Processing page ${progress.done} / ${progress.total}…`
              : "Re-encodes pages cleanly inside browser memory and bundles with pdf-lib object streams."}
          </div>
        </aside>
      </WorkspaceSplit>
      <BatchZipControl filename="weiber-compressed-documents.zip" accept=".pdf,application/pdf"
        instructions="Compress each PDF with these settings. Pages become images and lose selectable text, links, forms and signatures."
        convert={async (file) => {
          const value = await compressPdfViaRaster(new Uint8Array(await file.arrayBuffer()), {
            dpi, jpegQuality: quality, grayscale,
          });
          return {
            name: file.name.replace(/\.pdf$/i, "") + "-compressed.pdf",
            blob: new Blob([value.bytes.slice()], { type: "application/pdf" }),
          };
        }} />
    </div>
  );
}
