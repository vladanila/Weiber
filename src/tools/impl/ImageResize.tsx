"use client";

import { between, formats, useToolSettings } from "@/components/ToolSettings";
import { ToolChainBar } from "@/components/ToolChainBar";
import { BatchZipControl } from "@/components/BatchZipControl";

import {
  Download,
  FileUp,
  Lock,
  Sparkles,
  Trash2,
  Unlock,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  decodeImageAsset,
  generateSamplePhotoFile,
  resizeImageAsset,
  fitImageBox,
  printDimensions,
  type ImageEncodeResult,
  type ImageOutputFormat,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ImageResize({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [origSize, setOrigSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const pendingPreset = useRef(false);
  const { settings, update, controls, reset } = useToolSettings("image-resize", {
    targetW: 1280, targetH: 800, lockRatio: true as boolean, dpi: "300", quality: 90, format: "image/png" as ImageOutputFormat,
  }, {
    targetW: between(1, 6144), targetH: between(1, 6144), dpi: between(1, 100000),
    quality: between(20, 100), format: formats,
  }, (saved) => {
    pendingPreset.current = !origSize.w;
    if (!saved.lockRatio || !origSize.w) return saved;
    const box = fitImageBox(origSize.w, origSize.h, saved.targetW, saved.targetH);
    return { ...saved, targetW: box.w, targetH: box.h };
  });
  const { targetW, targetH, lockRatio, dpi, quality, format } = settings;
  const print = printDimensions(targetW, targetH, Number(dpi));
  const request = useMemo(() => ({ sourceFile, targetW, targetH, format, quality }),
    [sourceFile, targetW, targetH, format, quality]);
  const [output, setResult] = useState<{ request: typeof request; value: ImageEncodeResult } | null>(null);
  const result = output?.request === request ? output.value : null;
  const [isDragging, setIsDragging] = useState(false);

  const loadId = useRef(0);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const loadFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        notify("Please select a raster image", "warn");
        return;
      }
      const id = ++loadId.current;
      setSourceFile(null);
      setOrigSize({ w: 0, h: 0 });
      const asset = await decodeImageAsset(file).catch(() => null);
      if (!asset) {
        if (id === loadId.current) notify("Unable to open this image. Choose another file or retry.", "warn");
        return;
      }
      try {
        if (id !== loadId.current) return;
        setOrigSize({ w: asset.width, h: asset.height });
        const box = fitImageBox(asset.width, asset.height, Math.min(6144, asset.width), Math.min(6144, asset.height));
        const usePreset = pendingPreset.current;
        pendingPreset.current = false;
        const { width, height } = asset;
        reset((prev) => {
          if (usePreset && !prev.lockRatio) return prev;
          const size = usePreset ? fitImageBox(width, height, prev.targetW, prev.targetH) : box;
          return { ...prev, targetW: size.w, targetH: size.h };
        });
        setSourceFile(file);
        onRecordFile(file, tool.slug);
        notify(`Loaded ${file.name} (${asset.width}×${asset.height})`, "success");
      } finally {
        asset.release();
      }
    },
    [notify, onRecordFile, tool.slug, reset]
  );

  useEffect(() => {
    if (
      stagedInput?.mode !== "file" ||
      !stagedInput.file ||
      !stagedInput.mime.startsWith("image/")
    ) {
      return;
    }
    if (handoffRef.current === stagedInput.id) return;
    const f = stagedInput.file;
    const t = window.setTimeout(() => {
      handoffRef.current = stagedInput.id;
      onClearStagedInput();
      void loadFile(f);
    }, 20);
    return () => window.clearTimeout(t);
  }, [loadFile, onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!sourceFile || targetW <= 0 || targetH <= 0) return;
    let active = true;
    const t = window.setTimeout(() => {
      void resizeImageAsset(sourceFile, {
        targetWidth: targetW,
        targetHeight: targetH,
        format,
        quality,
      })
        .then((res) => {
          if (active) setResult({ request, value: res });
        })
        .catch(() => { if (active) notify("Unable to resize this image.", "warn"); });
    }, 40);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [sourceFile, targetW, targetH, format, quality, request, notify]);

  const setBox = ({ w, h }: { w: number; h: number }) => {
    update({ targetW: w, targetH: h });
  };
  const handleWidthChange = (nextW: number) => {
    const w = Math.max(1, Math.min(6144, Math.round(nextW)));
    if (lockRatio && origSize.w > 0) setBox(fitImageBox(origSize.w, origSize.h, w, 6144));
    else update({ targetW: w }, "width");
  };

  const handleHeightChange = (nextH: number) => {
    const h = Math.max(1, Math.min(6144, Math.round(nextH)));
    if (lockRatio && origSize.h > 0) setBox(fitImageBox(origSize.w, origSize.h, 6144, h));
    else update({ targetH: h }, "height");
  };

  const applyScale = (factor: number) => {
    if (origSize.w <= 0) return;
    setBox(fitImageBox(origSize.w, origSize.h, Math.min(6144, origSize.w * factor), Math.min(6144, origSize.h * factor)));
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void loadFile(f);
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
            <span>Select Image</span>
          </button>
          <button
            type="button"
            onClick={() => void generateSamplePhotoFile().then(loadFile)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Photo</span>
          </button>
          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setOrigSize({ w: 0, h: 0 });
                setResult(null);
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
          disabled={!result || !sourceFile}
          onClick={() => {
            if (!result || !sourceFile) return;
            const ext = IMAGE_FORMAT_OPTIONS.find((f) => f.mime === result.actualMime)?.ext ?? "png";
            const stem = sourceFile.name.replace(/\.[^.]+$/, "") || "resized";
            downloadBlob(result.blob, `${stem}-${result.width}x${result.height}.${ext}`);
            notify("Downloaded resized image", "success");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Download Resized</span>
        </button>
      </div>

      {controls}
      {result && sourceFile && <ToolChainBar currentSlug="image-resize" file={() => {
        const ext = IMAGE_FORMAT_OPTIONS.find((f) => f.mime === result.actualMime)?.ext ?? "png";
        return new File([result.blob], sourceFile.name.replace(/\.[^.]+$/, "") + "-resized." + ext, { type: result.actualMime });
      }} />}
      {/* Main Split */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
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
            if (f) void loadFile(f);
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop an image to resize to exact pixels or scale %
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Set exact target width and height with aspect ratio locking cleanly inside OffscreenCanvas.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select Image
                </button>
                <button
                  type="button"
                  onClick={() => void generateSamplePhotoFile().then(loadFile)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample Photo
                </button>
              </div>
            </div>
          ) : result ? (
            <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
              <BitmapPreviewCanvas
                source={result.blob}
                label="Resized image preview"
                className="h-auto max-h-[440px] w-auto max-w-full rounded-lg object-contain shadow-sm"
              />
            </div>
          ) : null}
        </div>

        {/* Dimensions Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="resize-w" className="block font-semibold text-[var(--text-primary)]">
                Width (px)
              </label>
              <input
                id="resize-w"
                type="number"
                min={1}
                max={6144}
                value={targetW}
                onChange={(e) => handleWidthChange(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="resize-h" className="block font-semibold text-[var(--text-primary)]">
                Height (px)
              </label>
              <input
                id="resize-h"
                type="number"
                min={1}
                max={6144}
                value={targetH}
                onChange={(e) => handleHeightChange(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="button"
            aria-pressed={lockRatio}
            onClick={() => update({ lockRatio: !lockRatio })}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-medium transition ${
              lockRatio
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            }`}
          >
            <span>Lock Aspect Ratio</span>
            {lockRatio ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
          </button>

          <details className="text-[var(--text-secondary)]">
            <summary className="cursor-pointer font-semibold">Print size &amp; aspect ratio</summary>
            <label className="my-2 flex items-center justify-between gap-2">
              Print resolution (DPI)
              <input type="number" min={1} step={1} value={dpi} onChange={(e) => update({ dpi: e.target.value }, "dpi")}
                className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2" />
            </label>
            <output className="block">
              {print ? `${print.aspect} · ${print.widthIn.toFixed(2)} × ${print.heightIn.toFixed(2)} in · ${(print.widthIn * 25.4).toFixed(1)} × ${(print.heightIn * 25.4).toFixed(1)} mm` : "Enter a positive whole DPI."}
            </output>
            <p className="mt-1">Estimates the print size of the dimensions above. The file’s DPI tag stays unchanged by this estimate.</p>
          </details>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Quick Scale</span>
            <div className="grid grid-cols-4 gap-1.5">
              {[0.25, 0.5, 0.75, 1].map((f) => (
                <button
                  key={f}
                  type="button"
                  disabled={!sourceFile}
                  onClick={() => applyScale(f)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 font-[family-name:var(--font-mono)] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] disabled:opacity-45"
                >
                  {f * 100}%
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Output Format</span>
            <div className="grid grid-cols-3 gap-1.5">
              {IMAGE_FORMAT_OPTIONS.slice(0, 3).map((opt) => (
                <button
                  key={opt.mime}
                  type="button"
                  onClick={() => update({ format: opt.mime })}
                  className={`rounded-xl border py-2 font-semibold ${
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

          {format !== "image/png" && (
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-[var(--text-primary)]">Quality</span>
                <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                  {quality}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                value={quality}
                onChange={(e) => update({ quality: Number(e.target.value) }, "quality")}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          )}
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {result
            ? `Original ${origSize.w}×${origSize.h} → Output ${result.width}×${result.height} (${formatBytes(result.blob.size)})`
            : "Ready to resize locally"}
        </span>
        <span className="text-[var(--text-muted)]">
          OffscreenCanvas resample · 0 bytes uploaded
        </span>
      </div>
      <BatchZipControl
        filename="weiber-resized.zip" accept="image/png,image/jpeg,image/webp,image/avif"
        instructions={`Use the current ${targetW} × ${targetH} box for all images. ${lockRatio ? "Each image keeps its proportions." : "Each image uses the exact dimensions."}`}
        convert={async (file) => {
          const resized = await resizeImageAsset(file, {
            targetWidth: targetW, targetHeight: targetH, fitWithin: lockRatio, format, quality,
          });
          const ext = IMAGE_FORMAT_OPTIONS.find((opt) => opt.mime === resized.actualMime)?.ext ?? "png";
          return { name: file.name.replace(/\.[^.]+$/, "") + "-resized." + ext, blob: resized.blob };
        }}
      />
    </div>
  );
}
