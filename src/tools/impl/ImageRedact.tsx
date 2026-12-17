"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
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
  renderRedactedImage,
  type ImageEncodeResult,
  type ImageRedactBox,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

interface DragDraft {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

export default function ImageRedact({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [boxes, setBoxes] = useState<ImageRedactBox[]>([]);
  const [mode, setMode] = useState<"pixelate" | "blur">("pixelate");
  const [intensity, setIntensity] = useState(18);
  const [format, setFormat] = useState<"image/png" | "image/webp" | "image/jpeg">("image/png");
  const [rendered, setRendered] = useState<ImageEncodeResult | null>(null);
  const [draft, setDraft] = useState<DragDraft | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const loadImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        notify("Please select a raster image", "warn");
        return;
      }
      setSourceFile(file);
      setBoxes([]);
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
    handoffRef.current = stagedInput.id;
    const f = stagedInput.file;
    const t = window.setTimeout(() => {
      onClearStagedInput();
      loadImage(f);
    }, 20);
    return () => window.clearTimeout(t);
  }, [loadImage, onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    const t = window.setTimeout(() => {
      void renderRedactedImage(sourceFile, {
        boxes,
        intensity,
        format,
        quality: 92,
      })
        .then((res) => {
          if (active) setRendered(res);
        })
        .catch(() => {});
    }, 30);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [sourceFile, boxes, intensity, format]);

  const toNorm = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!rendered) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNorm(e.clientX, e.clientY);
    setDraft({ startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    const pt = toNorm(e.clientX, e.clientY);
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
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        xPct,
        yPct,
        wPct,
        hPct,
        mode,
      },
    ]);
  };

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
          {boxes.length > 0 && (
            <button
              type="button"
              onClick={() => setBoxes((prev) => prev.slice(0, -1))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Undo Region
            </button>
          )}
          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setRendered(null);
                setBoxes([]);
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
            const ext = IMAGE_FORMAT_OPTIONS.find((f) => f.mime === format)?.ext ?? "png";
            const stem = sourceFile.name.replace(/\.[^.]+$/, "") || "redacted";
            downloadBlob(rendered.blob, `${stem}-blurred.${ext}`);
            notify("Downloaded redacted image", "success");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Download ({boxes.length} masks)</span>
        </button>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={300}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const f = e.dataTransfer.files?.[0];
            if (f) loadImage(f);
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDraggingFile ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop an image to pixelate or blur sensitive areas
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Drag boxes across faces, email addresses, API keys, or license plates cleanly on canvas—metadata is stripped on export.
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
            <div className="space-y-3">
              <p className="text-center text-xs text-[var(--text-muted)]">
                Drag anywhere across the image to add a {mode} mask box.
              </p>
              <div className="flex justify-center">
                <div
                  ref={stageRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="relative inline-block cursor-crosshair touch-none overflow-hidden rounded-xl border border-[var(--border-strong)] select-none"
                >
                  <BitmapPreviewCanvas
                    source={rendered.blob}
                    label="Redacted image preview"
                    className="block max-h-[460px] w-auto max-w-full"
                  />

                  {draft && (
                    <div
                      style={{
                        left: `${Math.min(draft.startX, draft.currX) * 100}%`,
                        top: `${Math.min(draft.startY, draft.currY) * 100}%`,
                        width: `${Math.abs(draft.currX - draft.startX) * 100}%`,
                        height: `${Math.abs(draft.currY - draft.startY) * 100}%`,
                      }}
                      className="pointer-events-none absolute border-2 border-dashed border-[var(--amber)] bg-[var(--amber)]/20"
                    />
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Redaction Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Brush Effect</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(["pixelate", "blur"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-xl border py-2 font-semibold capitalize ${
                    mode === m
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Strength / Block Size</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {intensity}px
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={42}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Export Format</span>
            <div className="grid grid-cols-3 gap-1.5">
              {IMAGE_FORMAT_OPTIONS.slice(0, 3).map((opt) => (
                <button
                  key={opt.mime}
                  type="button"
                  onClick={() => setFormat(opt.mime as "image/png" | "image/webp" | "image/jpeg")}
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

          {boxes.length > 0 && (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)]">
                  Regions ({boxes.length})
                </span>
                <button
                  type="button"
                  onClick={() => setBoxes([])}
                  className="text-[var(--text-muted)] hover:text-[var(--rose)]"
                >
                  Clear all
                </button>
              </div>
              <div className="max-h-36 space-y-1.5 overflow-y-auto">
                {boxes.map((b, i) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                  >
                    <span className="capitalize text-[var(--text-secondary)]">
                      #{i + 1} · {b.mode}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setBoxes((prev) => prev.filter((item) => item.id !== b.id))
                      }
                      aria-label={`Remove region ${i + 1}`}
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {rendered
            ? `${rendered.width}×${rendered.height} px · ${formatBytes(rendered.blob.size)}`
            : "Ready to pixelate or blur image areas"}
        </span>
        <span className="text-[var(--text-muted)]">
          Canvas rasterized locally · EXIF scrubbed · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
