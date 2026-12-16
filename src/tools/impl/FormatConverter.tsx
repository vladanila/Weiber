"use client";

import { packFiles } from "@/lib/zipTools";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { ToolChainBar } from "@/components/ToolChainBar";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  convertImageAsset,
  generateSamplePhotoFile,
  type ImageEncodeResult,
  type ImageOutputFormat,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

interface BatchItem {
  id: string;
  file: File;
}

interface ConvertedEntry {
  item: BatchItem;
  result: ImageEncodeResult | null;
  error: string | null;
}

const SAMPLE_SVG_MARKUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b132b"/>
      <stop offset="55%" stop-color="#134e4a"/>
      <stop offset="100%" stop-color="#2dd4bf"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" rx="36" fill="url(#g)"/>
  <circle cx="136" cy="180" r="64" fill="rgba(255,255,255,0.12)" stroke="#2dd4bf" stroke-width="4"/>
  <path d="M112 180 L132 200 L166 158" fill="none" stroke="#f8fafc" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="230" y="168" fill="#f8fafc" font-family="sans-serif" font-size="38" font-weight="700">WEIBER VECTOR</text>
  <text x="230" y="210" fill="#cbd5e1" font-family="monospace" font-size="18">640 x 360 SVG · Lossless Vector</text>
</svg>`;

const BACKGROUND_MODES = [
  { id: "transparent", label: "Transparent", hex: null },
  { id: "white", label: "White", hex: "#ffffff" },
  { id: "dark", label: "Obsidian", hex: "#0b0d12" },
  { id: "custom", label: "Custom", hex: "custom" },
] as const;

type BgModeId = (typeof BACKGROUND_MODES)[number]["id"];

function isImageOrSvgFile(file: File): boolean {
  return (
    file.type.startsWith("image/") ||
    file.name.toLowerCase().endsWith(".svg")
  );
}

function makeOutputName(originalName: string, mime: string, fallbackExt: string): string {
  const ext =
    IMAGE_FORMAT_OPTIONS.find((f) => f.mime === mime)?.ext ?? fallbackExt;
  const stem = originalName.replace(/\.[^.]+$/, "") || "converted";
  return `${stem}.${ext}`;
}

export default function FormatConverter({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [items, setItems] = useState<BatchItem[]>(() => {
    if (stagedInput?.mode === "file" && stagedInput.file && isImageOrSvgFile(stagedInput.file)) {
      return [{ id: `staged-${stagedInput.id}`, file: stagedInput.file }];
    }
    if (
      stagedInput?.mode === "text" &&
      stagedInput.text &&
      /^<svg[\s>]/i.test(stagedInput.text.trim())
    ) {
      const svgFile = new File([stagedInput.text.trim()], "staged-vector.svg", {
        type: "image/svg+xml",
      });
      return [{ id: `staged-svg-${stagedInput.id}`, file: svgFile }];
    }
    return [];
  });

  const [selectedId, setSelectedId] = useState<string | null>(
    () => items[0]?.id ?? null
  );
  const [format, setFormat] = useState<ImageOutputFormat>("image/png");
  const [quality, setQuality] = useState(90);
  const [scale, setScale] = useState<number>(1);
  const [bgMode, setBgMode] = useState<BgModeId>("transparent");
  const [customBg, setCustomBg] = useState("#2dd4bf");
  const request = useMemo(() => ({ items, format, quality, scale, bgMode, customBg }),
    [items, format, quality, scale, bgMode, customBg]);
  const [output, setOutput] = useState<{ request: typeof request; entries: ConvertedEntry[] } | null>(null);
  const results = output?.request === request ? output.entries : [];
  const processing = items.length > 0 && output?.request !== request;
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!stagedInput) return;
    const isMatch =
      (stagedInput.mode === "file" && stagedInput.file && isImageOrSvgFile(stagedInput.file)) ||
      (stagedInput.mode === "text" &&
        Boolean(stagedInput.text && /^<svg[\s>]/i.test(stagedInput.text.trim())));
    if (!isMatch) return;
    const timer = window.setTimeout(onClearStagedInput, 0);
    return () => window.clearTimeout(timer);
  }, [onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (items.length === 0) return;
    let active = true;

    const timer = window.setTimeout(() => {
      const fillHex =
        bgMode === "transparent"
          ? null
          : bgMode === "custom"
            ? customBg
            : bgMode === "white"
              ? "#ffffff"
              : "#0b0d12";

      void (async () => {
        const entries: ConvertedEntry[] = [];
        for (const item of items) {
          if (!active) return;
          try {
            const res = await convertImageAsset(item.file, {
              format,
              quality,
              scale,
              backgroundColor: fillHex,
            });
            entries.push({ item, result: res, error: null });
          } catch (err) {
            entries.push({
              item,
              result: null,
              error: err instanceof Error ? err.message : "Conversion failed",
            });
          }
        }
        if (active) setOutput({ request, entries });
      })();
    }, 60);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [items, format, quality, scale, bgMode, customBg, request]);

  const appendFiles = (incoming: File[]) => {
    const valid = incoming.filter(isImageOrSvgFile);
    if (valid.length === 0) {
      notify("Select PNG, JPEG, WebP, AVIF, GIF, or SVG files", "warn");
      return;
    }
    const next = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
    }));
    setItems((prev) => [...prev, ...next]);
    setSelectedId((prev) => prev ?? next[0]?.id ?? null);
    if (valid[0]) onRecordFile(valid[0], tool.slug);
    notify(
      valid.length === 1
        ? `Loaded ${valid[0].name}`
        : `Added ${valid.length} images to conversion queue`,
      "success"
    );
  };

  const handleLoadSampleSvg = () => {
    const file = new File([SAMPLE_SVG_MARKUP], "weiber-vector-badge.svg", {
      type: "image/svg+xml",
    });
    appendFiles([file]);
  };

  const handleLoadSamplePhoto = async () => {
    try {
      const sample = await generateSamplePhotoFile();
      appendFiles([sample]);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to create sample",
        "warn"
      );
    }
  };

  const activeEntry =
    results.find((r) => r.item.id === selectedId) ?? results[0] ?? null;

  const fallbackExt =
    IMAGE_FORMAT_OPTIONS.find((f) => f.mime === format)?.ext ?? "png";

  const handleDownloadSingle = (entry: ConvertedEntry) => {
    if (!entry.result) return;
    const outName = makeOutputName(
      entry.item.file.name,
      entry.result.actualMime,
      fallbackExt
    );
    downloadBlob(entry.result.blob, outName);
    notify(`Downloaded ${outName}`, "success");
  };

  const handleDownloadZip = async () => {
    const ready = results.filter(
      (r): r is { item: BatchItem; result: ImageEncodeResult; error: null } =>
        Boolean(r.result)
    );
    if (ready.length === 0) return;

    try {
      const archive = await packFiles(ready.map((entry) => ({
        name: makeOutputName(entry.item.file.name, entry.result.actualMime, fallbackExt),
        blob: entry.result.blob,
      })));
      downloadBlob(archive.blob, "weiber-converted-images.zip");
      notify(`Packed ${archive.count} files into ZIP`, "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create ZIP", "warn");
    }
  };

  const readyCount = results.filter((r) => r.result !== null).length;

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/*,.svg"
        className="sr-only"
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          if (list.length > 0) appendFiles(list);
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
            <span>Add Images / SVG</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSampleSvg}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample SVG</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLoadSamplePhoto()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <span>Sample PNG</span>
          </button>

          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setItems([]);
                setOutput(null);
                setSelectedId(null);
                onClearStagedInput();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear ({items.length})</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {readyCount > 1 && (
            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
            >
              <Archive className="size-3.5" />
              <span>Download All ({readyCount} ZIP)</span>
            </button>
          )}

          <button
            type="button"
            disabled={!activeEntry?.result}
            onClick={() => activeEntry && handleDownloadSingle(activeEntry)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Download Selected</span>
          </button>
        </div>
      </div>

      {activeEntry?.result && (
        <ToolChainBar currentSlug="image-convert" file={() => {
          const result = activeEntry.result!;
          return new File([result.blob], makeOutputName(activeEntry.item.file.name, result.actualMime, fallbackExt),
            { type: result.actualMime });
        }} />
      )}
      {/* Main Split */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left: Dropzone + Live Output Preview + Batch Queue */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = Array.from(e.dataTransfer.files ?? []);
            if (dropped.length > 0) appendFiles(dropped);
          }}
          className={`space-y-5 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {items.length === 0 ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <FileUp className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop PNG, JPEG, WebP, AVIF, GIF, or SVG files here
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Rasterize SVGs at 1x–3x scale or batch-convert images strictly in your browser with optional ZIP packaging.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  Select Files
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleSvg}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Try Sample SVG
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeEntry?.error && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{activeEntry.error}</span>
                </div>
              )}

              {activeEntry?.result && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Converted Preview ({activeEntry.item.file.name})
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                      {activeEntry.result.originalWidth}×{activeEntry.result.originalHeight} →{" "}
                      {activeEntry.result.width}×{activeEntry.result.height} ·{" "}
                      {formatBytes(activeEntry.result.blob.size)} ({activeEntry.result.actualMime})
                    </span>
                  </div>
                  <BitmapPreviewCanvas
                    source={activeEntry.result.blob}
                    label="Converted output preview"
                  />
                </div>
              )}

              {/* Queue list */}
              <div className="space-y-2">
                <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Conversion Queue ({items.length})
                </p>
                <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  {items.map((item) => {
                    const entry = results.find((r) => r.item.id === item.id);
                    const isSelected = activeEntry?.item.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                          isSelected ? "bg-[var(--accent-soft)]/50" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate font-semibold text-[var(--text-primary)]">
                            {item.file.name}
                          </p>
                          <p className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                            Source: {formatBytes(item.file.size)}
                            {entry?.result
                              ? ` → Output: ${formatBytes(entry.result.blob.size)} (${entry.result.width}×${entry.result.height})`
                              : entry?.error
                                ? ` · Error: ${entry.error}`
                                : " · Pending"}
                          </p>
                        </button>

                        <div className="flex items-center gap-2">
                          {entry?.result && (
                            <>
                              <CheckCircle2 className="size-3.5 text-[var(--accent)]" />
                              <button
                                type="button"
                                onClick={() => handleDownloadSingle(entry)}
                                aria-label={`Download ${item.file.name}`}
                                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                              >
                                Save .{IMAGE_FORMAT_OPTIONS.find((opt) => opt.mime === entry.result?.actualMime)?.ext ?? fallbackExt}
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setItems((prev) => prev.filter((x) => x.id !== item.id));
                            }}
                            aria-label={`Remove ${item.file.name}`}
                            className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--rose)]"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-6 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Output Codec
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {IMAGE_FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.mime}
                  type="button"
                  onClick={() => setFormat(opt.mime)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    format === opt.mime
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Scale Factor
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[0.5, 1, 2, 3].map((factor) => (
                <button
                  key={factor}
                  type="button"
                  onClick={() => setScale(factor)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                    scale === factor
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {factor}×
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Background Fill
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {BACKGROUND_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setBgMode(mode.id)}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                    bgMode === mode.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {bgMode === "custom" && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Custom background fill color"
                  value={customBg}
                  onChange={(e) => setCustomBg(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                />
                <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-secondary)]">
                  {customBg.toUpperCase()}
                </span>
              </div>
            )}
            {format === "image/jpeg" && bgMode === "transparent" && (
              <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                JPEG has no alpha channel; transparent pixels default to white (#FFFFFF).
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="convert-quality-slider"
                className="font-semibold text-[var(--text-primary)]"
              >
                Quality ({quality}%)
              </label>
              <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                {format === "image/png" ? "Lossless" : "Lossy"}
              </span>
            </div>
            <input
              id="convert-quality-slider"
              type="range"
              min={10}
              max={100}
              disabled={format === "image/png"}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)] disabled:opacity-40"
            />
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            {processing
              ? "Transcoding in browser Canvas…"
              : "SVG and raster inputs decode and convert locally. Multi-file batches pack directly into ZIP."}
          </div>
        </aside>
      </div>
    </div>
  );
}
