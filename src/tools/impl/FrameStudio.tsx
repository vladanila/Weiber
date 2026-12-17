"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  Copy,
  Download,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  FRAME_BACKDROP_PRESETS,
  generateSamplePhotoFile,
  renderFramedScreenshot,
  type FrameAspectRatio,
  type FrameStudioConfig,
  type ImageEncodeResult,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

const ASPECT_RATIOS: Array<{ id: FrameAspectRatio; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "16:9", label: "16:9" },
  { id: "4:3", label: "4:3" },
  { id: "1:1", label: "1:1" },
  { id: "9:16", label: "9:16" },
];

const EXPORT_FORMATS: Array<{
  mime: FrameStudioConfig["format"];
  label: string;
  ext: string;
}> = [
  { mime: "image/png", label: "PNG", ext: "png" },
  { mime: "image/webp", label: "WebP", ext: "webp" },
  { mime: "image/jpeg", label: "JPEG", ext: "jpg" },
];

export default function FrameStudio({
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

  const [config, setConfig] = useState<FrameStudioConfig>({
    backdropId: FRAME_BACKDROP_PRESETS[0].id,
    aspectRatio: "16:9",
    padding: 72,
    cornerRadius: 18,
    shadowDepth: 22,
    chromeBar: "dark",
    format: "image/png",
  });

  const [rendered, setRendered] = useState<ImageEncodeResult | null>(null);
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
      void renderFramedScreenshot(sourceFile, config)
        .then((res) => {
          if (!active) return;
          setRendered(res);
          setRendering(false);
        })
        .catch((err) => {
          if (!active) return;
          setRendered(null);
          setRendering(false);
          setError(
            err instanceof Error ? err.message : "Failed to compose frame"
          );
        });
    }, 50);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [sourceFile, config]);

  const handleLoadFile = (file: File) => {
    if (!file.type.startsWith("image/") && !file.name.toLowerCase().endsWith(".svg")) {
      notify("Please select a PNG, JPEG, WebP, or SVG capture", "warn");
      return;
    }
    setSourceFile(file);
    onRecordFile(file, tool.slug);
    notify(`Loaded ${file.name}`, "success");
  };

  const handleGenerateSample = async () => {
    try {
      const sample = await generateSamplePhotoFile();
      setSourceFile(sample);
      onRecordFile(sample, tool.slug);
      notify("Loaded 1280×800 sample capture", "info");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to generate sample",
        "warn"
      );
    }
  };

  const handleDownload = () => {
    if (!rendered || !sourceFile) return;
    const ext =
      EXPORT_FORMATS.find((f) => f.mime === rendered.actualMime)?.ext ??
      EXPORT_FORMATS.find((f) => f.mime === config.format)?.ext ??
      "png";
    const stem = sourceFile.name.replace(/\.[^.]+$/, "") || "capture";
    downloadBlob(rendered.blob, `${stem}-framed.${ext}`);
    notify(`Exported ${stem}-framed.${ext}`, "success");
  };

  const handleCopyPng = async () => {
    if (!sourceFile) return;
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
      notify("Image clipboard copy is unavailable in this browser; use Download instead", "warn");
      return;
    }
    try {
      const pngRes =
        rendered && rendered.actualMime === "image/png"
          ? rendered
          : await renderFramedScreenshot(sourceFile, {
              ...config,
              format: "image/png",
            });
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngRes.blob }),
      ]);
      notify("Copied framed PNG to clipboard", "success");
    } catch {
      notify("Clipboard image copy blocked; use Download instead", "warn");
    }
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
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Choose Screenshot</span>
          </button>

          <button
            type="button"
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Capture</span>
          </button>

          {sourceFile && (
            <button
              type="button"
              onClick={() => {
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!sourceFile}
            onClick={() => void handleCopyPng()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Copy className="size-3.5" />
            <span>Copy PNG</span>
          </button>

          <button
            type="button"
            disabled={!rendered}
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Download Framed</span>
          </button>
        </div>
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={320}>
        {/* Stage */}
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
          className={`flex min-h-[420px] flex-col justify-center border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <FileUp className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop a product screenshot to wrap in a studio backdrop
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Add gradient backdrops, macOS window chrome, corner rounding, and calibrated drop shadows offline.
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
                  Try Sample Capture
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
                    ? "Composing…"
                    : rendered
                      ? `${rendered.width}×${rendered.height} · ${formatBytes(rendered.blob.size)}`
                      : ""}
                </span>
              </div>

              <BitmapPreviewCanvas
                source={rendered?.blob ?? sourceFile}
                label="Framed screenshot output preview"
                className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
              />
            </div>
          )}
        </div>

        {/* Inspector */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Backdrop Preset
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {FRAME_BACKDROP_PRESETS.map((preset) => {
                const bg = `linear-gradient(${preset.angleDeg}deg, ${preset.stops.join(", ")})`;
                const selected = config.backdropId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-label={preset.label}
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, backdropId: preset.id }))
                    }
                    className={`group flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] transition ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    <span
                      className="h-7 w-full rounded-lg border border-black/15"
                      style={{ background: bg }}
                    />
                    <span className="truncate w-full text-center text-[10px]">
                      {preset.label.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Canvas Ratio
            </p>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, aspectRatio: r.id }))
                  }
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                    config.aspectRatio === r.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Window Chrome
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(["none", "dark", "light"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, chromeBar: mode }))}
                  className={`rounded-xl border py-1.5 text-xs font-medium capitalize transition ${
                    config.chromeBar === mode
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="frame-padding" className="font-semibold text-[var(--text-primary)]">
                  Padding ({config.padding}px)
                </label>
              </div>
              <input
                id="frame-padding"
                type="range"
                min={20}
                max={160}
                value={config.padding}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, padding: Number(e.target.value) }))
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="frame-radius" className="font-semibold text-[var(--text-primary)]">
                  Corner Radius ({config.cornerRadius}px)
                </label>
              </div>
              <input
                id="frame-radius"
                type="range"
                min={0}
                max={42}
                value={config.cornerRadius}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    cornerRadius: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="frame-shadow" className="font-semibold text-[var(--text-primary)]">
                  Shadow Depth ({config.shadowDepth}px)
                </label>
              </div>
              <input
                id="frame-shadow"
                type="range"
                min={0}
                max={48}
                value={config.shadowDepth}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    shadowDepth: Number(e.target.value),
                  }))
                }
                className="mt-1 w-full accent-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Export Format
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {EXPORT_FORMATS.map((fmt) => (
                <button
                  key={fmt.mime}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, format: fmt.mime }))
                  }
                  className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                    config.format === fmt.mime
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
