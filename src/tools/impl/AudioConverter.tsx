"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { useToolSettings } from "@/components/ToolSettings";
import { ToolChainBar } from "@/components/ToolChainBar";
import { BatchZipControl } from "@/components/BatchZipControl";

import { Download, FileUp, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import {
  convertAudioFileToWav,
  formatDuration,
  generateSampleWavFile,
  type AudioTrimResult,
} from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_RATES = [48000, 44100, 22050, 16000] as const;

export default function AudioConverter({
  tool,
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" ? stagedInput.file ?? null : null
  );
  const { settings, update, controls } = useToolSettings("audio-convert", {
    sampleRate: 44100 as (typeof SAMPLE_RATES)[number], mono: false as boolean, normalizePeak: true as boolean,
  }, { sampleRate: SAMPLE_RATES });
  const { sampleRate, mono, normalizePeak } = settings;
  const request = useMemo(() => ({ sourceFile, settings }), [sourceFile, settings]);
  const [output, setResult] = useState<{ request: typeof request; data: AudioTrimResult } | null>(null);
  const result = output?.request === request ? output.data : null;
  const previewUrl = useObjectUrl(result?.blob ?? null);
  const [busy, setBusy] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    const t = window.setTimeout(() => {
      setBusy(true);
      void convertAudioFileToWav(sourceFile, {
        targetSampleRate: sampleRate,
        mono,
        normalizePeak,
      })
        .then((res) => {
          if (active) {
            setResult({ request, data: res });
            setBusy(false);
          }
        })
        .catch(() => {
          if (active) {
            setBusy(false);
            setResult(null);
            notify("Could not decode this audio. Try another file or format.", "warn");
          }
        });
    }, 30);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [notify, sourceFile, sampleRate, mono, normalizePeak, request]);

  const loadFile = (f: File) => {
    setResult(null);
    setSourceFile(f);
    onRecordFile(f, tool.slug);
    notify(`Loaded ${f.name}`, "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      {controls}
      {result && sourceFile && <ToolChainBar currentSlug="audio-convert" file={() =>
        new File([result.blob], sourceFile.name.replace(/\.[^.]+$/, "") + "-converted.wav", { type: "audio/wav" })} />}
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadFile(f);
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
            <span>Select Audio</span>
          </button>
          <button
            type="button"
            onClick={() => loadFile(generateSampleWavFile())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Audio</span>
          </button>
          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setBusy(false);
                setSourceFile(null);
                setResult(null);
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
          disabled={!result || !sourceFile || busy}
          onClick={() => {
            if (!result || !sourceFile) return;
            const stem = sourceFile.name.replace(/\.[^.]+$/, "") || "audio";
            downloadBlob(result.blob, `${stem}-${sampleRate}hz.wav`);
            notify("Downloaded converted WAV", "success");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Download WAV</span>
        </button>
      </div>

      <WorkspaceSplit initial={300}>
        <div className="min-h-[300px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          {!sourceFile ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Convert MP3, OGG, FLAC, or M4A to resampled WAV
              </p>
              <p className="mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
                Resample to 16–48 kHz, mix down to mono for voice/podcasts, and optionally normalize peak loudness locally.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select Audio
                </button>
                <button
                  type="button"
                  onClick={() => loadFile(generateSampleWavFile())}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample Audio
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                  <p className="text-[var(--text-muted)]">Source File</p>
                  <p className="mt-0.5 truncate font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                    {sourceFile.name}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                  <p className="text-[var(--text-muted)]">Output Specs</p>
                  <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                    {result
                      ? `${result.sampleRate} Hz · ${result.numberOfChannels === 1 ? "Mono" : "Stereo"}`
                      : "Encoding…"}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                  <p className="text-[var(--text-muted)]">WAV Size</p>
                  <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                    {result ? `${formatBytes(result.blob.size)} · ${formatDuration(result.durationSeconds)}` : "—"}
                  </p>
                </div>
              </div>

              {previewUrl && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
                  <audio controls src={previewUrl} className="w-full" />
                </div>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <div className="space-y-1.5">
            <span className="block font-semibold text-[var(--text-primary)]">Sample Rate</span>
            <div className="grid grid-cols-2 gap-1.5">
              {SAMPLE_RATES.map((sr) => (
                <button
                  key={sr}
                  type="button"
                  onClick={() => update({ sampleRate: sr })}
                  className={`rounded-xl border py-2 font-[family-name:var(--font-mono)] font-bold ${
                    sampleRate === sr
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {sr / 1000} kHz
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
            <span className="font-medium text-[var(--text-primary)]">Mixdown to Mono</span>
            <input
              type="checkbox"
              checked={mono}
              onChange={(e) => update({ mono: e.target.checked })}
              className="size-4 accent-[var(--accent)]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
            <span className="font-medium text-[var(--text-primary)]">Normalize Peak (-1 dBFS)</span>
            <input
              type="checkbox"
              checked={normalizePeak}
              onChange={(e) => update({ normalizePeak: e.target.checked })}
              className="size-4 accent-[var(--accent)]"
            />
          </label>
        </aside>
      </WorkspaceSplit>
      <BatchZipControl
        filename="weiber-audio.zip" accept="audio/*"
        instructions="Apply the current sample rate, channel and normalization settings to each selected track."
        convert={async (file) => {
          const wav = await convertAudioFileToWav(file, { targetSampleRate: sampleRate, mono, normalizePeak });
          return { name: file.name.replace(/\.[^.]+$/, "") + "-" + sampleRate + "hz.wav", blob: wav.blob };
        }}
      />
    </div>
  );
}
