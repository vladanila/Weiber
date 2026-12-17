"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  AlertCircle,
  Download,
  FileUp,
  Film,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob, useWorkerTask } from "@/lib/browser";
import {
  generateSampleVideoFile,
  loadVideoClipMetadata,
  sampleVideoFramesRgba,
  type VideoClipMetadata,
} from "@/lib/videoTools";
import type { ToolComponentProps } from "@/tools/types";
import type { GifWorkerRequest, GifWorkerResponse } from "@/workers/gif.worker";

interface EncodedGifOutput {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  frameCount: number;
  elapsedMs: number;
}

export default function ClipToGif({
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
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fps, setFps] = useState(10);
  const [targetWidth, setTargetWidth] = useState(480);
  const [maxColors, setMaxColors] = useState(128);
  const [paletteMode, setPaletteMode] = useState<"per-frame" | "global">(
    "per-frame"
  );
  const [loopForever, setLoopForever] = useState(true);

  const [generatingSample, setGeneratingSample] = useState(false);
  const [samplingProgress, setSamplingProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [gifOutput, setGifOutput] = useState<EncodedGifOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const gifUrlRef = useRef<string | null>(null);

  const createGifWorker = useCallback(
    () => new Worker(new URL("@/workers/gif.worker.ts", import.meta.url)),
    []
  );

  const {
    status: workerStatus,
    run: runGifWorker,
    cancel: cancelGifWorker,
  } = useWorkerTask<GifWorkerRequest, GifWorkerResponse>(createGifWorker);

  const clearGifOutput = useCallback(() => {
    if (gifUrlRef.current) {
      URL.revokeObjectURL(gifUrlRef.current);
      gifUrlRef.current = null;
    }
    setGifOutput(null);
  }, []);

  useEffect(() => {
    return () => {
      if (gifUrlRef.current) {
        URL.revokeObjectURL(gifUrlRef.current);
        gifUrlRef.current = null;
      }
    };
  }, []);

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
        setStartSec(0);
        setEndSec(Math.max(0.2, Math.round(info.durationSeconds * 100) / 100));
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
    cancelGifWorker();
    clearGifOutput();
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
      cancelGifWorker();
      clearGifOutput();
      setMeta(null);
      setVideoFile(sample);
      onRecordFile(sample, tool.slug);
      notify("Generated 1.6s animated WebM clip locally", "info");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Sample video generation failed"
      );
    } finally {
      setGeneratingSample(false);
    }
  };

  const handleEncodeGif = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !meta) return;

    setError(null);
    clearGifOutput();
    const t0 = performance.now();

    try {
      setSamplingProgress({ done: 0, total: 1 });
      const sampled = await sampleVideoFramesRgba(videoEl, {
        startSec,
        endSec,
        fps,
        targetWidth,
        maxFrames: 100,
        onProgress: (done, total) => setSamplingProgress({ done, total }),
      });
      setSamplingProgress(null);

      const resp = await runGifWorker({
        width: sampled.width,
        height: sampled.height,
        delayMs: sampled.delayMs,
        maxColors,
        loop: loopForever,
        paletteMode,
        frames: sampled.frames,
      });

      if (!resp.ok) {
        setError(resp.error);
        return;
      }

      const bytesCopy = new Uint8Array(resp.gifBytes.byteLength);
      bytesCopy.set(resp.gifBytes);
      const blob = new Blob([bytesCopy], { type: "image/gif" });
      const url = URL.createObjectURL(blob);
      gifUrlRef.current = url;

      setGifOutput({
        blob,
        url,
        width: sampled.width,
        height: sampled.height,
        frameCount: resp.frameCount,
        elapsedMs: Math.round(performance.now() - t0),
      });
      notify(`Encoded ${resp.frameCount}-frame animated GIF`, "success");
    } catch (err) {
      setSamplingProgress(null);
      setError(err instanceof Error ? err.message : "GIF encoding failed");
    }
  };

  const handleDownloadGif = () => {
    if (!gifOutput || !videoFile) return;
    const stem = videoFile.name.replace(/\.[^.]+$/, "") || "clip";
    const filename = `${stem}.gif`;
    downloadBlob(gifOutput.blob, filename);
    notify(`Exported ${filename}`, "success");
  };

  const busy = generatingSample || samplingProgress !== null || workerStatus === "running";
  const duration = meta?.durationSeconds ?? 0;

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
            disabled={busy}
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
                cancelGifWorker();
                clearGifOutput();
                setSamplingProgress(null);
                setVideoFile(null);
                setMeta(null);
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
            disabled={!meta || busy}
            onClick={() => void handleEncodeGif()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-50"
          >
            <span>
              {samplingProgress
                ? `Sampling ${samplingProgress.done}/${samplingProgress.total}…`
                : workerStatus === "running"
                  ? "Encoding GIF…"
                  : "Encode GIF"}
            </span>
          </button>

          <button
            type="button"
            disabled={!gifOutput}
            onClick={handleDownloadGif}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Download GIF</span>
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
          <div className={videoFile ? "space-y-5" : "hidden"}>
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
                <AlertCircle className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Source Video
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                    {meta
                      ? `${meta.width}×${meta.height} · ${meta.durationSeconds.toFixed(2)}s`
                      : ""}
                  </span>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black">
                  <video
                    ref={videoRef}
                    controls
                    playsInline
                    muted
                    className="max-h-[280px] w-full object-contain"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Animated GIF Output
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--accent)]">
                    {gifOutput
                      ? `${gifOutput.width}×${gifOutput.height} · ${gifOutput.frameCount}f · ${formatBytes(gifOutput.blob.size)}`
                      : "Pending encode"}
                  </span>
                </div>
                <div className="flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  {gifOutput ? (
                    // Object URL blob renders looping animated GIF frames natively
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={gifOutput.url}
                      alt="Encoded animated GIF preview"
                      className="max-h-[260px] max-w-full rounded-xl object-contain"
                    />
                  ) : (
                    <div className="text-center text-xs text-[var(--text-muted)]">
                      {samplingProgress
                        ? `Capturing frame ${samplingProgress.done} / ${samplingProgress.total}…`
                        : workerStatus === "running"
                          ? "Quantizing palette and LZW stream in Web Worker…"
                          : 'Configure FPS & width, then click "Encode GIF".'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {!videoFile && (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Film className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop MP4 or WebM clips to convert into animated GIFs
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Frames are quantized and LZW-encoded inside a Web Worker with zero external APIs or COOP/COEP requirements.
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
                  disabled={busy}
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
              Time Range
            </p>
            <div className="mt-2 space-y-2.5">
              <div>
                <label htmlFor="gif-start" className="text-xs font-semibold text-[var(--text-primary)]">
                  Start ({startSec.toFixed(2)}s)
                </label>
                <input
                  id="gif-start"
                  type="range"
                  disabled={!meta}
                  min={0}
                  max={Math.max(0.1, endSec - 0.15)}
                  step={0.05}
                  value={startSec}
                  onChange={(e) => setStartSec(Number(e.target.value))}
                  className="mt-1 w-full accent-[var(--accent)] disabled:opacity-40"
                />
              </div>

              <div>
                <label htmlFor="gif-end" className="text-xs font-semibold text-[var(--text-primary)]">
                  End ({endSec.toFixed(2)}s)
                </label>
                <input
                  id="gif-end"
                  type="range"
                  disabled={!meta}
                  min={Math.min(duration, startSec + 0.15)}
                  max={Math.max(0.2, duration)}
                  step={0.05}
                  value={endSec}
                  onChange={(e) => setEndSec(Number(e.target.value))}
                  className="mt-1 w-full accent-[var(--accent)] disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Frame Rate (FPS)
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[6, 10, 12, 15].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setFps(rate)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                    fps === rate
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {rate}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Target Width
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[320, 480, 640].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setTargetWidth(w)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold transition ${
                    targetWidth === w
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Palette Tuning
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "per-frame", label: "Per-Frame" },
                  { id: "global", label: "Global" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaletteMode(m.id)}
                  className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                    paletteMode === m.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[64, 128, 256].map((colors) => (
                <button
                  key={colors}
                  type="button"
                  onClick={() => setMaxColors(colors)}
                  className={`rounded-xl border py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                    maxColors === colors
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {colors} colors
                </button>
              ))}
            </div>

            <label className="mt-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={loopForever}
                onChange={(e) => setLoopForever(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              Loop GIF infinitely
            </label>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            {gifOutput
              ? `Encoded ${gifOutput.frameCount} frames in ${gifOutput.elapsedMs}ms via gifenc Web Worker.`
              : "Caps burst extraction at 100 frames per GIF to keep browser encoding fast."}
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
