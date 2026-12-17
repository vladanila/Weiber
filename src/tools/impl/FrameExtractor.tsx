"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { ToolChainBar } from "@/components/ToolChainBar";

import { zipSync } from "fflate";
import {
  AlertCircle,
  Archive,
  Camera,
  Download,
  FileUp,
  Film,
  Sparkles,
  StepBack,
  StepForward,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  captureVideoFrameAt,
  generateSampleVideoFile,
  loadVideoClipMetadata,
  seekVideoTo,
  type CapturedVideoFrame,
  type VideoClipMetadata,
} from "@/lib/videoTools";
import type { ToolComponentProps } from "@/tools/types";

interface FrameStillEntry extends CapturedVideoFrame {
  id: string;
  ext: string;
}

const STILL_FORMATS = [
  { mime: "image/png" as const, label: "PNG", ext: "png" },
  { mime: "image/webp" as const, label: "WebP", ext: "webp" },
  { mime: "image/jpeg" as const, label: "JPEG", ext: "jpg" },
];

export default function FrameExtractor({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [videoFile, setVideoFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" &&
    stagedInput.file &&
    stagedInput.mime.startsWith("video/")
      ? stagedInput.file
      : null
  );
  const [meta, setMeta] = useState<VideoClipMetadata | null>(null);
  const [currentSec, setCurrentSec] = useState(0);
  const [format, setFormat] = useState<"image/png" | "image/webp" | "image/jpeg">(
    "image/png"
  );
  const [maxWidth, setMaxWidth] = useState<number | null>(null);
  const [burstCount, setBurstCount] = useState(6);
  const [stills, setStills] = useState<FrameStillEntry[]>([]);
  const [generatingSample, setGeneratingSample] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (
      stagedInput?.mode !== "file" ||
      !stagedInput.file ||
      !stagedInput.mime.startsWith("video/")
    ) {
      return;
    }
    const timer = window.setTimeout(onClearStagedInput, 0);
    return () => window.clearTimeout(timer);
  }, [onClearStagedInput, stagedInput]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoFile || !videoEl) return;

    let active = true;
    const objectUrl = URL.createObjectURL(videoFile);
    videoEl.src = objectUrl;
    videoEl.load();

    void loadVideoClipMetadata(videoEl)
      .then((info) => {
        if (!active) return;
        setMeta(info);
        setCurrentSec(0);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setMeta(null);
        setError(
          err instanceof Error ? err.message : "Could not decode video track"
        );
      });

    return () => {
      active = false;
      videoEl.removeAttribute("src");
      videoEl.load();
      URL.revokeObjectURL(objectUrl);
    };
  }, [videoFile]);

  const loadClip = (file: File) => {
    if (!file.type.startsWith("video/") && !/\.(mp4|webm|mov|mkv)$/i.test(file.name)) {
      notify("Select a browser-playable video file (.mp4, .webm, .mov)", "warn");
      return;
    }
    setStills([]);
    setMeta(null);
    setVideoFile(file);
    onRecordFile(file, tool.slug);
    notify(`Loaded ${file.name}`, "success");
  };

  const handleGenerateSample = async () => {
    setGeneratingSample(true);
    setError(null);
    try {
      const sample = await generateSampleVideoFile();
      setStills([]);
      setMeta(null);
      setVideoFile(sample);
      onRecordFile(sample, tool.slug);
      notify("Generated 1.6s 640×360 animated WebM sample locally", "info");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Sample video generation failed"
      );
    } finally {
      setGeneratingSample(false);
    }
  };

  const handleStep = async (deltaSec: number) => {
    const videoEl = videoRef.current;
    if (!videoEl || !meta) return;
    const next = Math.max(0, Math.min(meta.durationSeconds, currentSec + deltaSec));
    await seekVideoTo(videoEl, next);
    setCurrentSec(videoEl.currentTime);
  };

  const activeExt =
    STILL_FORMATS.find((f) => f.mime === format)?.ext ?? "png";

  const handleGrabSingle = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !meta) return;
    setExtracting(true);
    setError(null);
    try {
      const captured = await captureVideoFrameAt(videoEl, currentSec, {
        format,
        maxWidth,
      });
      setStills((prev) => [
        {
          ...captured,
          id: `${Date.now()}-${captured.timeSec.toFixed(3)}`,
          ext: activeExt,
        },
        ...prev,
      ]);
      notify(`Grabbed frame at ${captured.timeSec.toFixed(2)}s`, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Frame capture failed");
    } finally {
      setExtracting(false);
    }
  };

  const handleExtractBurst = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !meta) return;
    setExtracting(true);
    setError(null);
    try {
      const grabbed: FrameStillEntry[] = [];
      const dur = meta.durationSeconds;
      for (let i = 0; i < burstCount; i++) {
        const ratio = burstCount === 1 ? 0 : i / (burstCount - 1);
        const target = Math.min(Math.max(0, dur - 0.02), ratio * Math.max(0.05, dur - 0.04));
        const frame = await captureVideoFrameAt(videoEl, target, {
          format,
          maxWidth,
        });
        grabbed.push({
          ...frame,
          id: `${Date.now()}-${i}-${frame.timeSec.toFixed(3)}`,
          ext: activeExt,
        });
      }
      setStills(grabbed);
      notify(`Extracted ${grabbed.length} frames cleanly`, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Burst extraction failed");
    } finally {
      setExtracting(false);
    }
  };

  const handleDownloadStill = (frame: FrameStillEntry, index: number) => {
    const stem = videoFile?.name.replace(/\.[^.]+$/, "") || "video";
    const filename = `${stem}-f${index + 1}-${frame.timeSec.toFixed(2)}s.${frame.ext}`;
    downloadBlob(frame.blob, filename);
    notify(`Saved ${filename}`, "success");
  };

  const handleDownloadZip = async () => {
    if (stills.length === 0) return;
    const stem = videoFile?.name.replace(/\.[^.]+$/, "") || "video";
    const entries: Record<string, Uint8Array> = {};
    for (let i = 0; i < stills.length; i++) {
      const f = stills[i];
      const name = `${stem}-frame-${String(i + 1).padStart(2, "0")}-${f.timeSec.toFixed(2)}s.${f.ext}`;
      entries[name] = new Uint8Array(await f.blob.arrayBuffer());
    }
    const zipped = zipSync(entries, { level: 6 });
    const copy = new Uint8Array(zipped.byteLength);
    copy.set(zipped);
    downloadBlob(
      new Blob([copy], { type: "application/zip" }),
      `${stem}-frames.zip`
    );
    notify(`Bundled ${stills.length} frames into ZIP`, "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadClip(f);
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
            <span>Choose Video</span>
          </button>

          <button
            type="button"
            disabled={generatingSample}
            onClick={() => void handleGenerateSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>{generatingSample ? "Generating Clip…" : "Sample Clip"}</span>
          </button>

          {videoFile && (
            <button
              type="button"
              onClick={() => {
                setVideoFile(null);
                setMeta(null);
                setStills([]);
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
          {stills.length > 1 && (
            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
            >
              <Archive className="size-3.5" />
              <span>Download ZIP ({stills.length})</span>
            </button>
          )}

          <button
            type="button"
            disabled={!meta || extracting}
            onClick={() => void handleGrabSingle()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Camera className="size-3.5" />
            <span>Grab Frame</span>
          </button>
        </div>
      </div>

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
            if (dropped) loadClip(dropped);
          }}
          className={`space-y-5 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {/* Always mount video element so ref stays bound when loading */}
          <div className={videoFile ? "space-y-4" : "hidden"}>
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
                <AlertCircle className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black">
              <video
                ref={videoRef}
                controls
                playsInline
                muted
                onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                className="max-h-[340px] w-full object-contain"
              />
            </div>

            {meta && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                    Timestamp: {currentSec.toFixed(2)}s / {meta.durationSeconds.toFixed(2)}s
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                    {meta.width}×{meta.height}
                  </span>
                </div>

                <input
                  type="range"
                  aria-label="Seek video timestamp"
                  min={0}
                  max={meta.durationSeconds}
                  step={0.02}
                  value={currentSec}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setCurrentSec(next);
                    if (videoRef.current) {
                      void seekVideoTo(videoRef.current, next);
                    }
                  }}
                  className="w-full accent-[var(--accent)]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleStep(-0.1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <StepBack className="size-3.5" />
                      <span>-0.1s</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStep(-1 / 30)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      -1f
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStep(1 / 30)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      +1f
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStep(0.1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <span>+0.1s</span>
                      <StepForward className="size-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={extracting}
                    onClick={() => void handleExtractBurst()}
                    className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-50"
                  >
                    {extracting ? "Extracting…" : `Extract ${burstCount} Burst Frames`}
                  </button>
                </div>
              </div>
            )}

            {stills.length > 0 && (
              <div className="space-y-2.5">
                <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Captured Stills ({stills.length})
                </p>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {stills.map((frame, idx) => (
                    <div
                      key={frame.id}
                      className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                    >
                      <BitmapPreviewCanvas
                        source={frame.blob}
                        label={`Captured frame at ${frame.timeSec.toFixed(2)}s`}
                        className="aspect-video w-full rounded-xl bg-black object-contain"
                      />
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                          {frame.timeSec.toFixed(2)}s · {formatBytes(frame.blob.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownloadStill(frame, idx)}
                          aria-label={`Download frame at ${frame.timeSec.toFixed(2)}s`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          <Download className="size-3" />
                          <span>.{frame.ext}</span>
                        </button>
                      </div>
                      <ToolChainBar currentSlug="video-frame-grab" file={() => new File(
                        [frame.blob], `frame-${idx + 1}.${frame.ext}`, { type: frame.blob.type }
                      )} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {!videoFile && (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Film className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop MP4, WebM, or MOV video clips here
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Scrub frame-accurately, grab crisp PNG/WebP stills, or extract evenly spaced bursts packaged as a ZIP.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  Select Video
                </button>
                <button
                  type="button"
                  disabled={generatingSample}
                  onClick={() => void handleGenerateSample()}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
                >
                  {generatingSample ? "Recording Sample…" : "Try Sample Clip"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Still Format
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {STILL_FORMATS.map((fmt) => (
                <button
                  key={fmt.mime}
                  type="button"
                  onClick={() => setFormat(fmt.mime)}
                  className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                    format === fmt.mime
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Max Width
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(
                [
                  { val: null, label: "Original" },
                  { val: 1280, label: "1280px" },
                  { val: 720, label: "720px" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setMaxWidth(opt.val)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                    maxWidth === opt.val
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
              Batch Burst Frames
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[4, 6, 8, 12].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setBurstCount(count)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                    burstCount === count
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            {meta
              ? `Source: ${meta.width}×${meta.height} · ${meta.durationSeconds.toFixed(2)}s. Frame extraction executes offline using HTML5 video + Canvas.`
              : "Load a local video or generate the animated test clip to capture stills."}
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
