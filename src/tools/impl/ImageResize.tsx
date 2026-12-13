"use client";

import {
  Download,
  FileUp,
  Lock,
  Sparkles,
  Trash2,
  Unlock,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  decodeImageAsset,
  generateSamplePhotoFile,
  resizeImageAsset,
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
  const [targetW, setTargetW] = useState(1280);
  const [targetH, setTargetH] = useState(800);
  const [lockRatio, setLockRatio] = useState(true);
  const [format, setFormat] = useState<ImageOutputFormat>("image/png");
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState<ImageEncodeResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const loadFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        notify("Please select a raster image", "warn");
        return;
      }
      const asset = await decodeImageAsset(file);
      try {
        setOrigSize({ w: asset.width, h: asset.height });
        setTargetW(asset.width);
        setTargetH(asset.height);
        setSourceFile(file);
        onRecordFile(file, tool.slug);
        notify(`Loaded ${file.name} (${asset.width}×${asset.height})`, "success");
      } finally {
        asset.release();
      }
    },
    [notify, onRecordFile, tool.slug]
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
    handoffRef.current = stagedInput.id;
    const f = stagedInput.file;
    const t = window.setTimeout(() => {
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
          if (active) setResult(res);
        })
        .catch(() => {});
    }, 40);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [sourceFile, targetW, targetH, format, quality]);

  const handleWidthChange = (nextW: number) => {
    const cleanW = Math.max(1, Math.min(6144, nextW));
    setTargetW(cleanW);
    if (lockRatio && origSize.w > 0) {
      setTargetH(Math.max(1, Math.round((cleanW / origSize.w) * origSize.h)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const cleanH = Math.max(1, Math.min(6144, nextH));
    setTargetH(cleanH);
    if (lockRatio && origSize.h > 0) {
      setTargetW(Math.max(1, Math.round((cleanH / origSize.h) * origSize.w)));
    }
  };

  const applyScale = (factor: number) => {
    if (origSize.w <= 0) return;
    setTargetW(Math.max(1, Math.round(origSize.w * factor)));
    setTargetH(Math.max(1, Math.round(origSize.h * factor)));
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
            const ext = IMAGE_FORMAT_OPTIONS.find((f) => f.mime === format)?.ext ?? "png";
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
                disabled={!sourceFile}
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
                disabled={!sourceFile}
                value={targetH}
                onChange={(e) => handleHeightChange(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLockRatio((prev) => !prev)}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-medium transition ${
              lockRatio
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            }`}
          >
            <span>Lock Aspect Ratio</span>
            {lockRatio ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
          </button>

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
                  onClick={() => setFormat(opt.mime)}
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
                onChange={(e) => setQuality(Number(e.target.value))}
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
    </div>
  );
}
