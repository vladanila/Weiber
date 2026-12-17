"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  Check,
  Download,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  generateSamplePhotoFile,
  renderWatermarkedImage,
  type ImageEncodeResult,
  type ImageWatermarkConfig,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

const WATERMARK_COLORS = ["#ffffff", "#111827", "#0f766e", "#f59e0b"];

export default function ImageWatermark({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [config, setConfig] = useState<ImageWatermarkConfig>({
    text: "© Weiber Studio",
    mode: "tiled",
    opacity: 32,
    fontScale: 28,
    color: "#ffffff",
    format: "image/png",
    quality: 92,
  });
  const [rendered, setRendered] = useState<ImageEncodeResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const loadImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        notify("Please select a raster image", "warn");
        return;
      }
      setSourceFile(file);
      onRecordFile(file, tool.slug);
      notify(`Loaded ${file.name}`, "success");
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
    const f = stagedInput.file;
    const t = window.setTimeout(() => {
      handoffRef.current = stagedInput.id;
      onClearStagedInput();
      loadImage(f);
    }, 20);
    return () => window.clearTimeout(t);
  }, [loadImage, onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    const t = window.setTimeout(() => {
      void renderWatermarkedImage(sourceFile, config)
        .then((res) => {
          if (active) setRendered(res);
        })
        .catch(() => {});
    }, 30);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [sourceFile, config]);

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadImage(f);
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
            <span>Select Image</span>
          </button>
          <button
            type="button"
            onClick={() => void generateSamplePhotoFile().then(loadImage)}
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
                setRendered(null);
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
          disabled={!rendered || !sourceFile}
          onClick={() => {
            if (!rendered || !sourceFile) return;
            const ext =
              IMAGE_FORMAT_OPTIONS.find((f) => f.mime === config.format)?.ext ??
              "png";
            const stem = sourceFile.name.replace(/\.[^.]+$/, "") || "watermarked";
            downloadBlob(rendered.blob, `${stem}-watermarked.${ext}`);
            notify("Downloaded watermarked image", "success");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Download Watermarked</span>
        </button>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={300}>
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
            if (f) loadImage(f);
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop an image to stamp a clean tiled or corner watermark
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Customize watermark copy, opacity, scale, and color diagonally or in the bottom-right corner locally.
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
                  onClick={() => void generateSamplePhotoFile().then(loadImage)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample Photo
                </button>
              </div>
            </div>
          ) : rendered ? (
            <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
              <BitmapPreviewCanvas
                source={rendered.blob}
                label="Watermarked image preview"
                className="h-auto max-h-[460px] w-auto max-w-full rounded-lg object-contain shadow-sm"
              />
            </div>
          ) : null}
        </div>

        {/* Watermark Controls */}
        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <label htmlFor="wm-text" className="block font-semibold text-[var(--text-primary)]">
              Watermark Text
            </label>
            <input
              id="wm-text"
              type="text"
              value={config.text}
              onChange={(e) => setConfig((c) => ({ ...c, text: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Placement</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(["tiled", "corner"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, mode: m }))}
                  className={`rounded-xl border py-2 font-semibold capitalize ${
                    config.mode === m
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--text-primary)]">Text Color</span>
            <div className="flex items-center gap-2">
              {WATERMARK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => setConfig((c) => ({ ...c, color: hex }))}
                  className="flex size-6 items-center justify-center rounded-full border border-[var(--border-strong)]"
                  style={{ backgroundColor: hex }}
                >
                  {config.color === hex && (
                    <Check
                      className={`size-3 ${
                        hex === "#ffffff" ? "text-black" : "text-white"
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Opacity</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {config.opacity}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={90}
              value={config.opacity}
              onChange={(e) =>
                setConfig((c) => ({ ...c, opacity: Number(e.target.value) }))
              }
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Text Scale</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {config.fontScale}px
              </span>
            </div>
            <input
              type="range"
              min={14}
              max={64}
              value={config.fontScale}
              onChange={(e) =>
                setConfig((c) => ({ ...c, fontScale: Number(e.target.value) }))
              }
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Output Format</span>
            <div className="grid grid-cols-3 gap-1.5">
              {IMAGE_FORMAT_OPTIONS.slice(0, 3).map((opt) => (
                <button
                  key={opt.mime}
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      format: opt.mime as ImageWatermarkConfig["format"],
                    }))
                  }
                  className={`rounded-xl border py-2 font-semibold ${
                    config.format === opt.mime
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {rendered
            ? `${rendered.width}×${rendered.height} px · ${formatBytes(rendered.blob.size)}`
            : "Ready to stamp watermark locally"}
        </span>
        <span className="text-[var(--text-muted)]">
          Rendered locally on Canvas · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
