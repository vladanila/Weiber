"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Scissors, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { AudioWaveform } from "@/components/AudioWaveform";
import { formatBytes } from "@/data/catalog";
import {
  decodeAudioBlob,
  encodePcmWavBlob,
  formatDuration,
  generateSampleWavFile,
} from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioSilenceTrim({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file && stagedInput.mime.startsWith("audio/")
      ? stagedInput.file
      : null
  );
  const [thresholdDb, setThresholdDb] = useState(-38);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrl = useObjectUrl(outputBlob);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    setOutputBlob(null);
    onRecordFile(file, "audio-silence-trim");
  };

  const handleTrim = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const decoded = await decodeAudioBlob(sourceFile);
      const sr = decoded.sampleRate;
      const len = decoded.length;
      const chCount = decoded.numberOfChannels;
      const thresh = Math.pow(10, thresholdDb / 20);

      let first = 0;
      let last = len - 1;
      const c0 = decoded.getChannelData(0);
      while (first < len && Math.abs(c0[first]) < thresh) first++;
      while (last > first && Math.abs(c0[last]) < thresh) last--;

      const outLen = Math.max(1, last - first + 1);
      const outChannels: Float32Array[] = [];
      for (let c = 0; c < chCount; c++) {
        outChannels.push(decoded.getChannelData(c).slice(first, first + outLen));
      }

      const wav = encodePcmWavBlob(outChannels, sr);
      setOutputBlob(wav);
      setSummary(`Trimmed from ${formatDuration(len / sr)} → ${formatDuration(outLen / sr)}`);
      notify("Trimmed leading & trailing silence", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Silence trim failed", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="sr-only"
        onChange={(e) => {
          handleLoad(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{sourceFile ? "Replace Audio" : "Open Audio"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              handleLoad(generateSampleWavFile());
              notify("Loaded sample WAV", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Audio</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!sourceFile || busy}
            onClick={() => void handleTrim()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <Scissors className="size-3.5 text-[var(--accent)]" />
            <span>{busy ? "Trimming…" : "Trim Silence"}</span>
          </button>
          <button
            type="button"
            disabled={!outputBlob}
            onClick={() => {
              if (!outputBlob || !sourceFile) return;
              downloadBlob(
                outputBlob,
                `${sourceFile.name.replace(/\.[^.]+$/, "")}-trimmed.wav`
              );
              notify("Downloaded trimmed WAV", "success");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>Download WAV</span>
          </button>
        </div>
      </div>

      <WorkspaceSplit initial={280} className="gap-6 p-5 sm:p-6">
        <div className="space-y-4">
          {sourceFile ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
              <p className="font-[family-name:var(--font-mono)] font-semibold text-[var(--text-primary)]">
                {sourceFile.name} · {formatBytes(sourceFile.size)}
              </p>
              {summary && <p className="mt-1 text-[var(--accent)]">{summary}</p>}
            </div>
          ) : (
            <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
              Automatically trim quiet leading and trailing silence from audio clips.
            </div>
          )}

          {previewUrl && (
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <AudioWaveform
                blob={outputBlob}
                onSeek={(ratio) => {
                  const el = audioRef.current;
                  if (el && Number.isFinite(el.duration) && el.duration > 0) {
                    el.currentTime = ratio * el.duration;
                  }
                }}
              />
              <audio ref={audioRef} controls src={previewUrl} className="w-full" />
            </div>
          )}
        </div>

        <aside className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="flex justify-between">
            <span className="font-semibold text-[var(--text-primary)]">Silence Threshold</span>
            <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{thresholdDb} dBFS</span>
          </div>
          <input
            type="range"
            min={-60}
            max={-15}
            value={thresholdDb}
            onChange={(e) => setThresholdDb(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
