"use client";

import {
  AlertCircle,
  FileUp,
  Pause,
  Play,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import {
  formatDuration,
  generateSampleWavFile,
  inspectAudioFile,
  type AudioInspectionResult,
} from "@/lib/audioTools";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioInspector({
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
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audioFile) return;
    let active = true;
    const objectUrl = URL.createObjectURL(audioFile);

    const timer = window.setTimeout(() => {
      setError(null);
      if (audioRef.current) {
        audioRef.current.src = objectUrl;
      }
      void inspectAudioFile(audioFile)
        .then((res) => {
          if (active) setAnalysis(res);
        })
        .catch((err) => {
          if (!active) return;
          setAnalysis(null);
          setError(
            err instanceof Error ? err.message : "Unable to decode audio track"
          );
        });
    }, 40);

    return () => {
      active = false;
      window.clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
    };
  }, [audioFile]);

  // Draw responsive HiDPI waveform with playback progress highlight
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

    const peaks = analysis.peaks;
    const barGap = 2;
    const barWidth = Math.max(2, (width - peaks.length * barGap) / peaks.length);
    const step = width / peaks.length;
    const progressRatio =
      analysis.durationSeconds > 0
        ? currentTime / analysis.durationSeconds
        : 0;

    const styles = getComputedStyle(document.documentElement);
    const accentColor = styles.getPropertyValue("--accent").trim() || "#2dd4bf";
    const mutedColor =
      styles.getPropertyValue("--text-muted").trim() || "#64748b";

    peaks.forEach((amp, i) => {
      const x = i * step;
      const barHeight = Math.max(4, amp * (height - 20));
      const y = (height - barHeight) / 2;
      ctx.fillStyle = i / peaks.length <= progressRatio ? accentColor : mutedColor;
      ctx.globalAlpha = i / peaks.length <= progressRatio ? 1 : 0.45;
      ctx.fillRect(x, y, barWidth, barHeight);
    });
    ctx.globalAlpha = 1;
  }, [analysis, currentTime]);

  const handleSelectFile = (file: File) => {
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioFile(file);
    onRecordFile(file, tool.slug);
    notify(`Decoded ${file.name} via Web Audio`, "success");
  };

  const handleGenerateSample = () => {
    const wav = generateSampleWavFile();
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioFile(wav);
    onRecordFile(wav, tool.slug);
    notify("Generated 2.4s stereo WAV sample locally", "info");
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !audioFile) return;
    if (el.paused) {
      void el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleWaveformSeek = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const el = audioRef.current;
    if (!canvas || !el || !analysis) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * analysis.durationSeconds;
    el.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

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
        }}
      />

      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setIsPlaying(false)}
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
            <span>Open audio</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Generate WAV Sample</span>
          </button>

          {audioFile && (
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                setIsPlaying(false);
                setAudioFile(null);
                setAnalysis(null);
                setError(null);
                setCurrentTime(0);
                onClearStagedInput();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {audioFile && analysis && (
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            {isPlaying ? (
              <>
                <Pause className="size-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" />
                <span>Play</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Main Content */}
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
        className={`p-5 sm:p-6 ${isDragging ? "bg-[var(--accent-soft)]" : ""}`}
      >
        {!audioFile ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
            <p className="text-base font-bold text-[var(--text-primary)]">
              Drop an audio track to inspect locally
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
              Decodes MP3, WAV, OGG, FLAC, and AAC directly via Web Audio API to analyze waveform, sample rate, channels, peak, and RMS loudness.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
              >
                <FileUp className="size-3.5" />
                Choose audio file
              </button>
              <button
                type="button"
                onClick={handleGenerateSample}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Sparkles className="size-3.5 text-[var(--amber)]" />
                Try 2.4s Stereo WAV
              </button>
            </div>
          </div>
        ) : error ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-6 text-center text-xs text-[var(--rose)]">
            <AlertCircle className="size-7" />
            <p className="mt-2 font-semibold">{error}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Waveform Canvas */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                  {audioFile.name}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                  {formatDuration(currentTime)} /{" "}
                  {analysis ? formatDuration(analysis.durationSeconds) : "0:00.00"}
                </span>
              </div>
              <canvas
                ref={canvasRef}
                onClick={handleWaveformSeek}
                aria-label="Interactive audio waveform"
                className="h-40 w-full cursor-pointer rounded-xl"
              />
              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                Click anywhere on the waveform to seek.
              </p>
            </div>

            {/* Audio Metrics Grid */}
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: "Duration",
                  value: analysis ? formatDuration(analysis.durationSeconds) : "—",
                },
                {
                  label: "Sample Rate",
                  value: analysis ? `${analysis.sampleRate.toLocaleString()} Hz` : "—",
                },
                {
                  label: "Channels",
                  value: analysis
                    ? analysis.numberOfChannels === 2
                      ? "Stereo (2)"
                      : analysis.numberOfChannels === 1
                        ? "Mono (1)"
                        : `${analysis.numberOfChannels} ch`
                    : "—",
                },
                {
                  label: "Peak Level",
                  value: analysis ? `${analysis.peakDbfs} dBFS` : "—",
                },
                {
                  label: "RMS Loudness",
                  value: analysis ? `${analysis.rmsDbfs} dBFS` : "—",
                },
                {
                  label: "File Size",
                  value: formatBytes(audioFile.size),
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5"
                >
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {analysis
            ? `Web Audio decoded · ${analysis.lengthSamples.toLocaleString()} samples`
            : "Web Audio API ready"}
        </span>
        <span className="text-[var(--text-muted)]">
          Decoded locally in browser · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
