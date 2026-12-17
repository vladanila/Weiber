"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  ArrowDown,
  ArrowUp,
  Download,
  FileUp,
  Layers,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import {
  formatDuration,
  generateSampleWavFile,
  generateSecondSampleWavFile,
  mergeAudioFilesToWav,
  type AudioTrimResult,
} from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import { ToolChainBar } from "@/components/ToolChainBar";
import { AudioWaveform } from "@/components/AudioWaveform";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioMerger({
  tool,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [tracks, setTracks] = useState<File[]>([]);
  const [gapSeconds, setGapSeconds] = useState(0.25);
  const [merged, setMerged] = useState<AudioTrimResult | null>(null);
  const previewUrl = useObjectUrl(merged?.blob ?? null);
  const [busy, setBusy] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const appendTracks = (list: File[]) => {
    const valid = list.filter((f) => f.type.startsWith("audio/"));
    if (valid.length === 0) {
      notify("Select audio files (WAV, MP3, OGG, M4A)", "warn");
      return;
    }
    setTracks((prev) => [...prev, ...valid]);
    setMerged(null);
    onRecordFile(valid[0], tool.slug);
    notify(`Added ${valid.length} track(s)`, "success");
  };

  const moveTrack = (idx: number, delta: -1 | 1) => {
    const next = idx + delta;
    if (next < 0 || next >= tracks.length) return;
    setTracks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
    setMerged(null);
  };

  const handleMerge = async () => {
    if (tracks.length === 0) return;
    setBusy(true);
    try {
      const res = await mergeAudioFilesToWav(tracks, gapSeconds);
      setMerged(res);
      notify(`Merged ${tracks.length} tracks (${formatDuration(res.durationSeconds)})`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Audio merge failed", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="audio/*"
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) appendTracks(Array.from(e.target.files));
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Add Tracks</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTracks([generateSampleWavFile(), generateSecondSampleWavFile()]);
              setMerged(null);
              notify("Loaded 2 sample audio tracks", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Tracks (2)</span>
          </button>
          {tracks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTracks([]);
                setMerged(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={tracks.length < 1 || busy}
            onClick={() => void handleMerge()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <Layers className="size-3.5 text-[var(--accent)]" />
            <span>{busy ? "Merging…" : `Merge (${tracks.length})`}</span>
          </button>

          <button
            type="button"
            disabled={!merged}
            onClick={() => {
              if (!merged) return;
              downloadBlob(merged.blob, "weiber-merged.wav");
              notify("Downloaded merged WAV", "success");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>Download WAV</span>
          </button>
        </div>
      </div>

      <WorkspaceSplit initial={280}>
        <div className="min-h-[320px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          {tracks.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Combine multiple audio clips into one seamless WAV file
              </p>
              <p className="mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
                Reorder tracks, insert optional silence gaps, and join cleanly using Web Audio OfflineAudioContext.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Add Tracks
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTracks([generateSampleWavFile(), generateSecondSampleWavFile()]);
                    setMerged(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try 2 Sample Tracks
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                {tracks.map((t, idx) => (
                  <div
                    key={`${t.name}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-muted)]">
                        #{idx + 1}
                      </span>
                      <span className="truncate font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                        {t.name}
                      </span>
                      <span className="shrink-0 text-[var(--text-muted)]">
                        {formatBytes(t.size)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move track ${idx + 1} up`}
                        disabled={idx === 0}
                        onClick={() => moveTrack(idx, -1)}
                        className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] disabled:opacity-35"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move track ${idx + 1} down`}
                        disabled={idx === tracks.length - 1}
                        onClick={() => moveTrack(idx, 1)}
                        className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] disabled:opacity-35"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {merged && previewUrl && (
                <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 text-xs">
                  <p className="mb-2 font-semibold text-[var(--text-primary)]">
                    Merged Preview · {formatDuration(merged.durationSeconds)} · {merged.sampleRate} Hz
                  </p>
                  <AudioWaveform
                    blob={merged?.blob ?? null}
                    onSeek={(ratio) => {
                      const el = audioRef.current;
                      if (el && Number.isFinite(el.duration) && el.duration > 0) {
                        el.currentTime = ratio * el.duration;
                      }
                    }}
                  />
                  <audio ref={audioRef} controls src={previewUrl} className="w-full" />
                  {merged && (
                    <ToolChainBar
                      file={new File([merged.blob], "weiber-merged.wav", { type: "audio/wav" })}
                      currentSlug="audio-merge"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between font-semibold">
              <span className="text-[var(--text-primary)]">Silence Gap Between Clips</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--accent)]">
                {gapSeconds.toFixed(2)}s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={gapSeconds}
              onChange={(e) => {
                setGapSeconds(Number(e.target.value));
                setMerged(null);
              }}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
