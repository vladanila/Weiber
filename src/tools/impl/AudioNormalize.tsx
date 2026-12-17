"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Sliders, Sparkles } from "lucide-react";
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

export default function AudioNormalize({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file && stagedInput.mime.startsWith("audio/")
      ? stagedInput.file
      : null
  );
  const [targetDb, setTargetDb] = useState(-1);
  const [fadeInSec, setFadeInSec] = useState(0.5);
  const [fadeOutSec, setFadeOutSec] = useState(0.8);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [durationSec, setDurationSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrl = useObjectUrl(outputBlob);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    setOutputBlob(null);
    onRecordFile(file, "audio-normalize");
  };

  const handleSample = () => {
    const sample = generateSampleWavFile();
    handleLoad(sample);
    notify("Loaded sample WAV audio", "info");
  };

  const handleProcess = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const decoded = await decodeAudioBlob(sourceFile);
      const sr = decoded.sampleRate;
      const len = decoded.length;
      const chCount = decoded.numberOfChannels;

      let maxAbs = 0;
      const channels: Float32Array[] = [];
      for (let c = 0; c < chCount; c++) {
        const data = new Float32Array(decoded.getChannelData(c));
        for (let i = 0; i < data.length; i++) {
          const a = Math.abs(data[i]);
          if (a > maxAbs) maxAbs = a;
        }
        channels.push(data);
      }

      const targetAmp = Math.pow(10, targetDb / 20);
      const gain = maxAbs > 0 ? targetAmp / maxAbs : 1;
      const fadeInSamples = Math.floor(fadeInSec * sr);
      const fadeOutSamples = Math.floor(fadeOutSec * sr);

      for (const ch of channels) {
        for (let i = 0; i < len; i++) {
          let env = 1;
          if (fadeInSamples > 0 && i < fadeInSamples) {
            env *= i / fadeInSamples;
          }
          if (fadeOutSamples > 0 && i >= len - fadeOutSamples) {
            env *= Math.max(0, (len - i) / fadeOutSamples);
          }
          ch[i] = Math.max(-1, Math.min(1, ch[i] * gain * env));
        }
      }

      const wav = encodePcmWavBlob(channels, sr);
      setOutputBlob(wav);
      setDurationSec(len / sr);
      notify(`Normalized to ${targetDb} dBFS`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Audio processing failed", "warn");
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
            onClick={handleSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Audio</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!sourceFile || busy}
            onClick={() => void handleProcess()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
          >
            <Sliders className="size-3.5 text-[var(--accent)]" />
            <span>{busy ? "Processing…" : "Normalize & Fade"}</span>
          </button>
          <button
            type="button"
            disabled={!outputBlob}
            onClick={() => {
              if (!outputBlob || !sourceFile) return;
              downloadBlob(
                outputBlob,
                `${sourceFile.name.replace(/\.[^.]+$/, "")}-normalized.wav`
              );
              notify("Downloaded normalized WAV", "success");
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
            </div>
          ) : (
            <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
              Open an audio file or load the sample WAV to peak-normalize and apply fade ramps.
            </div>
          )}

          {previewUrl && (
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--accent)]">
                Normalized Output · {formatDuration(durationSec)}
              </p>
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

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Peak Target</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{targetDb} dBFS</span>
            </div>
            <input
              type="range"
              min={-12}
              max={0}
              step={0.5}
              value={targetDb}
              onChange={(e) => setTargetDb(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Fade In</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{fadeInSec}s</span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.1}
              value={fadeInSec}
              onChange={(e) => setFadeInSec(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Fade Out</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{fadeOutSec}s</span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.1}
              value={fadeOutSec}
              onChange={(e) => setFadeOutSec(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
