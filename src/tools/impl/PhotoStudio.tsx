"use client";

import { BatchZipControl } from "@/components/BatchZipControl";

import {
  AlertCircle,
  Download,
  FileUp,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { HistoryButtons, PresetControls, useEditHistory } from "@/components/EditControls";
import { DraftBar } from "@/components/DraftRecovery";
import { between, parseSettings } from "@/components/ToolSettings";
import { useEffect, useMemo, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  DEFAULT_PHOTO_EDITS,
  PHOTO_FILTER_PRESETS,
  generateSamplePhotoFile,
  renderEditedPhoto,
  type ImageEncodeResult,
  type PhotoCropAspect,
  type PhotoEditConfig,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

const ASPECT_OPTIONS: Array<{ id: PhotoCropAspect; label: string }> = [
  { id: "original", label: "Original" },
  { id: "16:9", label: "16:9" },
  { id: "4:3", label: "4:3" },
  { id: "1:1", label: "1:1" },
  { id: "9:16", label: "9:16" },
];

const EXPORT_FORMATS: Array<{
  mime: PhotoEditConfig["format"];
  label: string;
  ext: string;
}> = [
  { mime: "image/png", label: "PNG", ext: "png" },
  { mime: "image/webp", label: "WebP", ext: "webp" },
  { mime: "image/jpeg", label: "JPEG", ext: "jpg" },
];

export default function PhotoStudio({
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
  const [edits, setEdits, history, resetEdits] = useEditHistory<PhotoEditConfig>(DEFAULT_PHOTO_EDITS);
  const request = useMemo(() => ({ sourceFile, edits }), [sourceFile, edits]);
  const [output, setRendered] = useState<{ request: typeof request; data: ImageEncodeResult } | null>(null);
  const rendered = output?.request === request ? output.data : null;
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (
      stagedInput?.mode !== "file" ||
      !stagedInput.file ||
      !stagedInput.mime.startsWith("image/")
    ) {
      return;
    }
    const timer = window.setTimeout(onClearStagedInput, 0);
    return () => window.clearTimeout(timer);
  }, [onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;

    const timer = window.setTimeout(() => {
      setRendering(true);
      setError(null);
      void renderEditedPhoto(sourceFile, edits)
        .then((res) => {
          if (!active) return;
          setRendered({ request, data: res });
          setRendering(false);
        })
        .catch((err) => {
          if (!active) return;
          setRendering(false);
          setError(
            err instanceof Error ? err.message : "Failed to render photo edits"
          );
        });
    }, 50);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [sourceFile, edits, request]);

  const handleLoadFile = (file: File) => {
    if (!file.type.startsWith("image/") && !file.name.toLowerCase().endsWith(".svg")) {
      notify("Select a PNG, JPEG, WebP, AVIF, or SVG image", "warn");
      return;
    }
    resetEdits(edits);
    setSourceFile(file);
    onRecordFile(file, tool.slug);
    notify(`Loaded ${file.name}`, "success");
  };

  const handleGenerateSample = async () => {
    try {
      const sample = await generateSamplePhotoFile();
      resetEdits(edits);
      setSourceFile(sample);
      onRecordFile(sample, tool.slug);
      notify("Generated 1280×800 sample photo locally", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Sample failed", "warn");
    }
  };

  const parseEdits = (raw: unknown) => parseSettings({ ...DEFAULT_PHOTO_EDITS }, {
    rotateDeg: [0, 90, 180, 270], aspectPreset: ["original", "16:9", "4:3", "1:1", "9:16"],
    format: EXPORT_FORMATS.map((fmt) => fmt.mime), quality: between(10, 100),
    insetPct: between(0, 35), brightness: between(50, 150), contrast: between(50, 150),
    saturate: between(0, 200), sepia: between(0, 100), blur: between(0, 8), captionText: (text) => text.length <= 2000,
  }, raw);

  const handleDownload = () => {
    if (!rendered || !sourceFile) return;
    const ext =
      EXPORT_FORMATS.find((f) => f.mime === rendered.actualMime)?.ext ??
      EXPORT_FORMATS.find((f) => f.mime === edits.format)?.ext ??
      "png";
    const stem = sourceFile.name.replace(/\.[^.]+$/, "") || "photo";
    const filename = `${stem}-edited.${ext}`;
    downloadBlob(rendered.blob, filename);
    notify(`Exported ${filename}`, "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,.svg"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLoadFile(f);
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
            <span>Open Image</span>
          </button>

          <button
            type="button"
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Photo</span>
          </button>

          <button
            type="button"
            onClick={() => setEdits(DEFAULT_PHOTO_EDITS)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="size-3.5" />
            <span>Reset Edits</span>
          </button>

          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                resetEdits(DEFAULT_PHOTO_EDITS);
                setSourceFile(null);
                setRendered(null);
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
          disabled={!rendered}
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Download className="size-3.5" />
          <span>Export Photo</span>
        </button>
      </div>

      <DraftBar scope={tool.slug} settingsOnly value={{ ...edits }} parse={parseEdits} apply={setEdits} />
      <div className="wb-editor">
        <HistoryButtons history={history} />
        <PresetControls scope="photo-editor" value={{ ...edits, captionText: "" }}
          parse={parseEdits}
          onApply={(saved) => setEdits({ ...saved, captionText: edits.captionText })} />
      </div>
      {rendered && sourceFile && <ToolChainBar currentSlug="photo-editor" file={() => {
        const ext = EXPORT_FORMATS.find((f) => f.mime === rendered.actualMime)?.ext ?? "png";
        return new File([rendered.blob], sourceFile.name.replace(/\.[^.]+$/, "") + "-edited." + ext, { type: rendered.actualMime });
      }} />}
      {/* Main Split */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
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
            if (dropped) handleLoadFile(dropped);
          }}
          className={`flex min-h-[440px] flex-col justify-center border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <SlidersHorizontal className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop any photo to crop, rotate, grade, and caption locally
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Non-destructive Canvas pipeline supporting aspect-ratio framing, color presets, blur, watermark captioning, and WebP/JPEG/PNG export.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  Select Image
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateSample()}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Try Sample Photo
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {sourceFile.name}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                  {rendering
                    ? "Rendering…"
                    : rendered
                      ? `${rendered.width}×${rendered.height} · ${formatBytes(rendered.blob.size)} · ${edits.rotateDeg}°`
                      : ""}
                </span>
              </div>

              <BitmapPreviewCanvas
                source={rendered?.blob ?? sourceFile}
                label="Edited photo output preview"
                className="max-h-[430px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
              />
            </div>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          {/* Transform + Aspect Crop */}
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Transform &amp; Crop
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setEdits((e) => ({
                    ...e,
                    rotateDeg: ((e.rotateDeg + 90) % 360) as PhotoEditConfig["rotateDeg"],
                  }))
                }
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              >
                <RotateCw className="size-3.5" />
                <span>Rotate 90°</span>
              </button>

              <button
                type="button"
                aria-pressed={edits.flipH}
                onClick={() => setEdits((e) => ({ ...e, flipH: !e.flipH }))}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border py-1.5 text-xs font-medium transition ${
                  edits.flipH
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                <FlipHorizontal2 className="size-3.5" />
                <span>Flip H</span>
              </button>

              <button
                type="button"
                aria-pressed={edits.flipV}
                onClick={() => setEdits((e) => ({ ...e, flipV: !e.flipV }))}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border py-1.5 text-xs font-medium transition ${
                  edits.flipV
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                <FlipVertical2 className="size-3.5" />
                <span>Flip V</span>
              </button>
            </div>

            <div className="mt-2 grid grid-cols-[minmax(64px,1.45fr)_repeat(4,minmax(0,1fr))] gap-1">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEdits((e) => ({ ...e, aspectPreset: opt.id }))}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                    edits.aspectPreset === opt.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label
                htmlFor="photo-inset"
                className="flex justify-between text-xs font-semibold text-[var(--text-primary)]"
              >
                <span>Zoom Crop ({edits.insetPct}%)</span>
              </label>
              <input
                id="photo-inset"
                type="range"
                min={0}
                max={35}
                value={edits.insetPct}
                onChange={(e) =>
                  setEdits((prev) => ({ ...prev, insetPct: Number(e.target.value) }), "insetPct")
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>
          </div>

          {/* Filter Presets & Grading */}
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Color Grading
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {PHOTO_FILTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setEdits((e) => ({ ...e, ...preset.patch }))}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="photo-bright" className="text-xs font-semibold text-[var(--text-primary)]">
                Brightness ({edits.brightness}%)
              </label>
              <input
                id="photo-bright"
                type="range"
                min={50}
                max={150}
                value={edits.brightness}
                onChange={(e) =>
                  setEdits((p) => ({ ...p, brightness: Number(e.target.value) }), "brightness")
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <label htmlFor="photo-contrast" className="text-xs font-semibold text-[var(--text-primary)]">
                Contrast ({edits.contrast}%)
              </label>
              <input
                id="photo-contrast"
                type="range"
                min={50}
                max={150}
                value={edits.contrast}
                onChange={(e) =>
                  setEdits((p) => ({ ...p, contrast: Number(e.target.value) }), "contrast")
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <label htmlFor="photo-saturate" className="text-xs font-semibold text-[var(--text-primary)]">
                Saturation ({edits.saturate}%)
              </label>
              <input
                id="photo-saturate"
                type="range"
                min={0}
                max={200}
                value={edits.saturate}
                onChange={(e) =>
                  setEdits((p) => ({ ...p, saturate: Number(e.target.value) }), "saturate")
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <label htmlFor="photo-blur" className="text-xs font-semibold text-[var(--text-primary)]">
                Blur ({edits.blur}px)
              </label>
              <input
                id="photo-blur"
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={edits.blur}
                onChange={(e) =>
                  setEdits((p) => ({ ...p, blur: Number(e.target.value) }), "blur")
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>
          </div>

          {/* Caption + Export */}
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <div>
              <label htmlFor="photo-caption" className="block text-xs font-semibold text-[var(--text-primary)]">
                Corner Stamp (Optional)
              </label>
              <input
                id="photo-caption"
                type="text"
                value={edits.captionText}
                onChange={(e) =>
                  setEdits((p) => ({ ...p, captionText: e.target.value }), "captionText")
                }
                placeholder="e.g. Weiber Studio · Local"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Export Format
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {EXPORT_FORMATS.map((fmt) => (
                  <button
                    key={fmt.mime}
                    type="button"
                    onClick={() => setEdits((p) => ({ ...p, format: fmt.mime }))}
                    className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                      edits.format === fmt.mime
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
      <BatchZipControl filename="weiber-edited-photos.zip" accept="image/png,image/jpeg,image/webp,image/avif"
        instructions="Apply the current crop, rotation, filter, caption and output format to each photo."
        convert={async (file) => {
          const value = await renderEditedPhoto(file, edits);
          const ext = EXPORT_FORMATS.find((opt) => opt.mime === value.actualMime)?.ext ?? "png";
          return { name: file.name.replace(/\.[^.]+$/, "") + "-edited." + ext, blob: value.blob };
        }} />
    </div>
  );
}
