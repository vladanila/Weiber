"use client";

import { BatchZipControl } from "@/components/BatchZipControl";

import {
  AlertCircle,
  Download,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { between, formats, useToolSettings } from "@/components/ToolSettings";
import { ToolChainBar } from "@/components/ToolChainBar";
import { useObjectUrl } from "@/lib/useObjectUrl";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  compressImageFile,
  generateSamplePhotoFile,
  type ImageEncodeResult,
  type ImageOutputFormat,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

function BitmapPreviewCanvas({
  source,
  label,
}: {
  source: Blob | null;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    let cancelled = false;

    void createImageBitmap(source)
      .then((bmp) => {
        if (cancelled) {
          bmp.close();
          return;
        }
        canvas.width = bmp.width;
        canvas.height = bmp.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, bmp.width, bmp.height);
          ctx.drawImage(bmp, 0, 0);
        }
        bmp.close();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [source]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={label}
      className="max-h-[280px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
    />
  );
}

export default function ImageCompressor({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" &&
    stagedInput.file &&
    stagedInput.mime.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const { settings, update, controls } = useToolSettings("image-compress", {
    format: "image/webp" as ImageOutputFormat, quality: 80, maxWidth: "",
  }, { format: formats, quality: between(10, 100), maxWidth: (v) => !v || between(16, 8192)(v) });
  const { format, quality, maxWidth } = settings;
  const request = useMemo(() => ({ sourceFile, format, quality, maxWidth }), [sourceFile, format, quality, maxWidth]);
  const [output, setEncoded] = useState<{ request: typeof request; value: ImageEncodeResult } | null>(null);
  const encoded = output?.request === request ? output.value : null;
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState<"side-by-side" | "split">("side-by-side");
  const [splitPct, setSplitPct] = useState(50);

  const originalUrl = useObjectUrl(sourceFile);
  const compressedUrl = useObjectUrl(encoded?.blob ?? null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;

    const timer = window.setTimeout(() => {
      setProcessing(true);
      setError(null);
      const parsedMax = Number(maxWidth);
      void compressImageFile(sourceFile, {
        format,
        quality,
        maxWidth: Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : null,
      })
        .then((res) => {
          if (!active) return;
          setEncoded({ request, value: res });
          setProcessing(false);
        })
        .catch((err) => {
          if (!active) return;
          setEncoded(null);
          setProcessing(false);
          setError(
            err instanceof Error ? err.message : "Failed to decode image"
          );
        });
    }, 60);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [sourceFile, format, quality, maxWidth, request]);

  const handleSelectFile = (file: File) => {
    setSourceFile(file);
    onRecordFile(file, tool.slug);
    notify(`Loaded ${file.name} into OffscreenCanvas`, "success");
  };

  const handleGenerateSample = async () => {
    try {
      const sample = await generateSamplePhotoFile();
      setSourceFile(sample);
      onRecordFile(sample, tool.slug);
      notify("Generated 1280×800 PNG sample locally", "info");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to generate sample",
        "warn"
      );
    }
  };

  const handleDownload = () => {
    if (!encoded || !sourceFile) return;
    const ext =
      IMAGE_FORMAT_OPTIONS.find((f) => f.mime === encoded.actualMime)?.ext ??
      IMAGE_FORMAT_OPTIONS.find((f) => f.mime === format)?.ext ??
      "webp";
    const baseName = sourceFile.name.replace(/\.[^.]+$/, "");
    downloadBlob(encoded.blob, `${baseName}-compressed.${ext}`);
    notify(`Exported ${baseName}-compressed.${ext}`, "success");
  };

  const savingsPct =
    sourceFile && encoded
      ? Math.round((1 - encoded.blob.size / Math.max(1, sourceFile.size)) * 100)
      : null;

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectFile(f);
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
            <span>Choose image</span>
          </button>

          <button
            type="button"
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Generate Sample</span>
          </button>

          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setEncoded(null);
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
          disabled={!encoded}
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Download className="size-3.5" />
          <span>Download Compressed</span>
        </button>
      </div>

      {controls}
      {/* Main Split */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left: Dropzone or Before/After Canvas Previews */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleSelectFile(f);
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile ? (
            <div className="flex min-h-[330px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop an image to compress locally
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Supports PNG, JPEG, WebP, AVIF, and GIF. Re-encoding on OffscreenCanvas automatically strips EXIF metadata with zero uploads.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select image
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateSample()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try 1280×800 Sample
                </button>
              </div>
            </div>
          ) : error ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-6 text-center text-xs text-[var(--rose)]">
              <AlertCircle className="size-7" />
              <p className="mt-2 font-semibold">{error}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setCompareMode("side-by-side")}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      compareMode === "side-by-side"
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Side-by-Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode("split")}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      compareMode === "split"
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Split Slider
                  </button>
                </div>
                {compareMode === "split" && (
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                    Original {splitPct}% · Compressed {100 - splitPct}%
                  </span>
                )}
              </div>

              {compareMode === "split" && originalUrl && compressedUrl ? (
                <div className="space-y-2">
                  <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={compressedUrl}
                      alt="Compressed"
                      className="max-h-[420px] w-full object-contain select-none"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={originalUrl}
                      alt="Original"
                      style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                      className="absolute inset-0 m-auto max-h-[420px] w-full object-contain select-none"
                    />
                    <div
                      style={{ left: `${splitPct}%` }}
                      className="pointer-events-none absolute inset-y-0 w-0.5 bg-[var(--accent)] shadow-sm"
                    >
                      <div className="absolute left-1/2 top-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] font-[family-name:var(--font-mono)] text-[10px] font-bold text-[var(--text-primary)] shadow">
                        ↔
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={splitPct}
                      onChange={(e) => setSplitPct(Number(e.target.value))}
                      aria-label="Before and after split position"
                      className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Original
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                    {formatBytes(sourceFile.size)}
                    {encoded
                      ? ` · ${encoded.originalWidth}×${encoded.originalHeight}`
                      : ""}
                  </span>
                </div>
                <BitmapPreviewCanvas
                  source={sourceFile}
                  label="Original image preview"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--accent)]">
                    Compressed
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
                    {encoded
                      ? `${formatBytes(encoded.blob.size)} · ${encoded.width}×${encoded.height}`
                      : "Encoding…"}
                  </span>
                </div>
                <BitmapPreviewCanvas
                  source={encoded?.blob ?? null}
                  label="Compressed image preview"
                />
              </div>

              {encoded && sourceFile && (
                <div className="sm:col-span-2">
                  <ToolChainBar
                    file={
                      new File(
                        [encoded.blob],
                        `${sourceFile.name.replace(/\.[^.]+$/, "") || "image"}-compressed.${
                          IMAGE_FORMAT_OPTIONS.find((f) => f.mime === encoded.actualMime)?.ext ?? "webp"
                        }`,
                        { type: encoded.blob.type }
                      )
                    }
                    currentSlug="image-compress"
                  />
                </div>
              )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Format, Quality, Resize & Savings */}
        <aside className="space-y-6 bg-[var(--bg-elevated)]/40 p-5">
          {/* Size Summary */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Compression Result
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--accent)]">
                {savingsPct !== null
                  ? savingsPct >= 0
                    ? `-${savingsPct}%`
                    : `+${Math.abs(savingsPct)}%`
                  : "—"}
              </span>
              <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-secondary)]">
                {sourceFile && encoded
                  ? `${formatBytes(sourceFile.size)} → ${formatBytes(encoded.blob.size)}`
                  : "No image loaded"}
              </span>
            </div>
            {encoded && encoded.actualMime !== format && (
              <p className="mt-2 text-[11px] text-[var(--amber)]">
                Browser fallback encoded as {encoded.actualMime}
              </p>
            )}
          </div>

          {/* Output Format */}
          <div className="space-y-2">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Target Format
            </h2>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
              {IMAGE_FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.mime}
                  type="button"
                  onClick={() => update({ format: opt.mime })}
                  className={`rounded-lg py-1.5 font-semibold transition ${
                    format === opt.mime
                      ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality Slider */}
          <label className="block space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-secondary)]">
                Quality
              </span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                {format === "image/png" ? "Lossless" : `${quality}%`}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              disabled={format === "image/png"}
              value={quality}
              onChange={(e) => update({ quality: Number(e.target.value) }, "quality")}
              className="w-full accent-[var(--accent)] disabled:opacity-40"
            />
          </label>

          {/* Max Width */}
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Max Width (px, optional)
            </span>
            <input
              type="number"
              min={16}
              max={8192}
              value={maxWidth}
              onChange={(e) => update({ maxWidth: e.target.value }, "maxWidth")}
              placeholder="Original width"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
        </aside>
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {processing
            ? "Encoding on OffscreenCanvas…"
            : encoded
              ? `Ready · ${encoded.actualMime} · EXIF stripped`
              : "OffscreenCanvas ready"}
        </span>
        <span className="text-[var(--text-muted)]">
          {encoded ? `${formatBytes(encoded.blob.size)} output` : "Local processing"} · No uploads
        </span>
      </div>
      <BatchZipControl filename="weiber-compressed-images.zip" accept="image/png,image/jpeg,image/webp,image/avif"
        instructions="Use the selected format, quality and maximum width for every image."
        convert={async (file) => {
          const value = await compressImageFile(file, { format, quality, maxWidth: Number(maxWidth) || null });
          const ext = IMAGE_FORMAT_OPTIONS.find((opt) => opt.mime === value.actualMime)?.ext ?? "png";
          return { name: file.name.replace(/\.[^.]+$/, "") + "-compressed." + ext, blob: value.blob };
        }} />
    </div>
  );
}
