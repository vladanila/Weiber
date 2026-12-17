"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { ToolChainBar } from "@/components/ToolChainBar";

import {
  AlertCircle,
  Download,
  FileUp,
  Pause,
  Play,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import {
  formatDuration,
  generateSampleWavFile,
  inspectAudioFile,
  trimAudioFileToWav,
  type AudioInspectionResult,
  type AudioTrimOptions,
  type AudioTrimResult,
} from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioClipper({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [audioFile, setAudioFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" &&
    stagedInput.file &&
    stagedInput.mime.startsWith("audio/")
      ? stagedInput.file
      : null
  );
  const [analysis, setAnalysis] = useState<AudioInspectionResult | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(0.05);
  const [fadeOutSec, setFadeOutSec] = useState(0.15);
  const [sampleRate, setSampleRate] =
    useState<AudioTrimOptions["targetSampleRate"]>("source");

  const request = useMemo(() => ({ audioFile, analysis, startSec, endSec, fadeInSec, fadeOutSec, sampleRate }), [audioFile, analysis, startSec, endSec, fadeInSec, fadeOutSec, sampleRate]);
  const [output, setTrimmed] = useState<{ request: typeof request; value: AudioTrimResult } | null>(null);
  const trimmed = output?.request === request ? output.value : null;
  const [trimming, setTrimming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (
      stagedInput?.mode !== "file" ||
      !stagedInput.file ||
      !stagedInput.mime.startsWith("audio/")
    ) {
      return;
    }
    const timer = window.setTimeout(onClearStagedInput, 0);
    return () => window.clearTimeout(timer);
  }, [onClearStagedInput, stagedInput]);

  useEffect(() => {
    if (!audioFile) return;
    let active = true;
    const objectUrl = URL.createObjectURL(audioFile);

    const timer = window.setTimeout(() => {
      setError(null);
      setTrimmed(null);
      if (audioRef.current) {
        audioRef.current.src = objectUrl;
      }
      void inspectAudioFile(audioFile, 140)
        .then((res) => {
          if (!active) return;
          setAnalysis(res);
          const dur = res.durationSeconds;
          setStartSec(0);
          setEndSec(Math.max(0.1, Math.round(dur * 100) / 100));
        })
        .catch((err) => {
          if (!active) return;
          setAnalysis(null);
          setError(
            err instanceof Error ? err.message : "Unable to decode audio track"
          );
        });
    }, 30);

    return () => {
      active = false;
      window.clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
    };
  }, [audioFile]);

  // Compute live trimmed WAV result when bounds or options change
  useEffect(() => {
    if (!audioFile || !analysis || endSec <= startSec + 0.04) return;
    let active = true;

    const timer = window.setTimeout(() => {
      setTrimming(true);
      void trimAudioFileToWav(audioFile, {
        startSec,
        endSec,
        fadeInSec,
        fadeOutSec,
        targetSampleRate: sampleRate,
      })
        .then((res) => {
          if (!active) return;
          setTrimmed({ request, value: res });
          setTrimming(false);
        })
        .catch((err) => {
          if (!active) return;
          setTrimming(false);
          setError(err instanceof Error ? err.message : "Trim failed");
        });
    }, 100);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [audioFile, analysis, startSec, endSec, fadeInSec, fadeOutSec, sampleRate, request]);

  // Draw waveform with active trim highlight
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analysis) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 720;
    const height = 160;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const dur = Math.max(0.05, analysis.durationSeconds);
    const startRatio = Math.max(0, Math.min(1, startSec / dur));
    const endRatio = Math.max(startRatio, Math.min(1, endSec / dur));

    const styles = getComputedStyle(document.documentElement);
    const accentColor = styles.getPropertyValue("--accent").trim() || "#2dd4bf";
    const mutedColor = styles.getPropertyValue("--text-muted").trim() || "#64748b";
    const amberColor = styles.getPropertyValue("--amber").trim() || "#f59e0b";

    // Highlight active trim band
    const xStart = startRatio * width;
    const xEnd = endRatio * width;
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.1;
    ctx.fillRect(xStart, 0, Math.max(2, xEnd - xStart), height);
    ctx.globalAlpha = 1;

    const peaks = analysis.peaks;
    const step = width / peaks.length;
    const barWidth = Math.max(2, step - 2);

    peaks.forEach((amp, i) => {
      const ratio = i / peaks.length;
      const inRange = ratio >= startRatio && ratio <= endRatio;
      const barH = Math.max(4, amp * (height - 22));
      const y = (height - barH) / 2;
      ctx.fillStyle = inRange ? accentColor : mutedColor;
      ctx.globalAlpha = inRange ? 0.95 : 0.3;
      ctx.fillRect(i * step, y, barWidth, barH);
    });
    ctx.globalAlpha = 1;

    // Trim boundary markers
    ctx.fillStyle = amberColor;
    ctx.fillRect(xStart, 0, 2, height);
    ctx.fillRect(Math.max(0, xEnd - 2), 0, 2, height);

    // Current playhead
    const playX = Math.max(0, Math.min(width - 2, (currentTime / dur) * width));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(playX, 0, 2, height);
  }, [analysis, startSec, endSec, currentTime]);

  const handleSelectFile = (file: File) => {
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioFile(file);
    onRecordFile(file, tool.slug);
    notify(`Loaded ${file.name} for clipping`, "success");
  };

  const handleGenerateSample = () => {
    const wav = generateSampleWavFile();
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioFile(wav);
    onRecordFile(wav, tool.slug);
    notify("Generated 2.4s stereo WAV sample locally", "info");
  };

  const togglePlaySelection = () => {
    const el = audioRef.current;
    if (!el || !audioFile) return;
    if (el.paused) {
      if (el.currentTime < startSec || el.currentTime >= endSec - 0.02) {
        el.currentTime = startSec;
      }
      void el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleExportWav = () => {
    if (!trimmed || !audioFile) return;
    const stem = audioFile.name.replace(/\.[^.]+$/, "") || "clip";
    const filename = `${stem}-trimmed.wav`;
    downloadBlob(trimmed.blob, filename);
    notify(`Exported ${filename}`, "success");
  };

  const duration = analysis?.durationSeconds ?? 0;

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectFile(f);
          e.target.value = "";
        }}
      />

      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
          if (endSec > startSec && t >= endSec) {
            e.currentTarget.pause();
            e.currentTarget.currentTime = startSec;
            setIsPlaying(false);
          }
        }}
        onEnded={() => setIsPlaying(false)}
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
            <span>Choose Audio</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample WAV</span>
          </button>

          {audioFile && (
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                setIsPlaying(false);
                setAudioFile(null);
                setAnalysis(null);
                setTrimmed(null);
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
          disabled={!trimmed || trimming}
          onClick={handleExportWav}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Download className="size-3.5" />
          <span>Export Trimmed WAV</span>
        </button>
      </div>

      {/* Main Layout */}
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
            if (dropped) handleSelectFile(dropped);
          }}
          className={`space-y-5 border-b border-[var(--border-subtle)] p-4 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!audioFile ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Scissors className="size-9 text-[var(--accent)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Drop MP3, WAV, OGG, FLAC, or M4A audio here
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                Trim exact time ranges, add clean fade-in/fade-out ramps, and bounce uncompressed PCM WAV files in-browser.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  Select Audio
                </button>
                <button
                  type="button"
                  onClick={handleGenerateSample}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Try Sample WAV
                </button>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={!analysis}
                    onClick={togglePlaySelection}
                    aria-label={isPlaying ? "Pause selection" : "Play selection"}
                    className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] disabled:opacity-50"
                  >
                    {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
                  </button>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {audioFile.name}
                    </p>
                    <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                      {formatDuration(currentTime)} / {formatDuration(duration)} · Selection{" "}
                      {formatDuration(Math.max(0, endSec - startSec))}
                    </p>
                  </div>
                </div>

                {trimmed && (
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--accent)]">
                    Output WAV: {formatBytes(trimmed.blob.size)}
                  </span>
                )}
              </div>

              {trimmed && audioFile && !trimming && (
                <ToolChainBar currentSlug="audio-trimmer" file={() => new File(
                  [trimmed.blob], audioFile.name.replace(/\.[^.]+$/, "") + "-trimmed.wav",
                  { type: "audio/wav" }
                )} />
              )}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <canvas
                  ref={canvasRef}
                  aria-label="Audio trim waveform visualization"
                  onClick={(e) => {
                    if (!analysis || !audioRef.current) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(
                      0,
                      Math.min(1, (e.clientX - rect.left) / rect.width)
                    );
                    const nextT = ratio * analysis.durationSeconds;
                    audioRef.current.currentTime = nextT;
                    setCurrentTime(nextT);
                  }}
                  className="h-40 w-full cursor-pointer"
                />
                <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                  Teal region marks exported selection · Click anywhere on waveform to seek
                </p>
              </div>
            </>
          )}
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Trim Range
            </p>
            <div className="mt-3 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="trim-start-slider" className="font-semibold text-[var(--text-primary)]">
                    Start ({startSec.toFixed(2)}s)
                  </label>
                  <button
                    type="button"
                    disabled={!analysis}
                    onClick={() => setStartSec(0)}
                    className="text-[11px] text-[var(--accent)] hover:underline disabled:opacity-40"
                  >
                    0.00s
                  </button>
                </div>
                <input
                  id="trim-start-slider"
                  type="range"
                  disabled={!analysis}
                  min={0}
                  max={Math.max(0.1, endSec - 0.1)}
                  step={0.05}
                  value={startSec}
                  onChange={(e) => setStartSec(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[var(--accent)] disabled:opacity-40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="trim-end-slider" className="font-semibold text-[var(--text-primary)]">
                    End ({endSec.toFixed(2)}s)
                  </label>
                  <button
                    type="button"
                    disabled={!analysis}
                    onClick={() =>
                      setEndSec(Math.max(0.1, Math.round(duration * 100) / 100))
                    }
                    className="text-[11px] text-[var(--accent)] hover:underline disabled:opacity-40"
                  >
                    Max
                  </button>
                </div>
                <input
                  id="trim-end-slider"
                  type="range"
                  disabled={!analysis}
                  min={Math.min(duration, startSec + 0.1)}
                  max={Math.max(0.2, duration)}
                  step={0.05}
                  value={endSec}
                  onChange={(e) => setEndSec(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[var(--accent)] disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Fade Ramps
            </p>
            <div className="mt-2 space-y-2.5">
              <div>
                <label htmlFor="fade-in-slider" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Fade In ({fadeInSec.toFixed(2)}s)
                </label>
                <input
                  id="fade-in-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={fadeInSec}
                  onChange={(e) => setFadeInSec(Number(e.target.value))}
                  className="mt-1 w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <label htmlFor="fade-out-slider" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Fade Out ({fadeOutSec.toFixed(2)}s)
                </label>
                <input
                  id="fade-out-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={fadeOutSec}
                  onChange={(e) => setFadeOutSec(Number(e.target.value))}
                  className="mt-1 w-full accent-[var(--accent)]"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              WAV Sample Rate
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "source", label: "Source" },
                  { id: 44100, label: "44.1 kHz" },
                  { id: 22050, label: "22.05 kHz" },
                ] as const
              ).map((rate) => (
                <button
                  key={String(rate.id)}
                  type="button"
                  onClick={() => setSampleRate(rate.id)}
                  className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                    sampleRate === rate.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {rate.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            {trimming
              ? "Encoding lossless PCM WAV…"
              : trimmed
                ? `Ready: ${trimmed.durationSeconds.toFixed(2)}s · ${trimmed.sampleRate} Hz · ${trimmed.numberOfChannels}ch (${formatBytes(trimmed.blob.size)})`
                : "Adjust Start/End sliders and export lossless WAV cleanly in-browser."}
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
