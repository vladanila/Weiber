"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import {
  formatDuration,
  generateSampleWavFile,
  transformAudioSpeedReverse,
  type AudioTrimResult,
} from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioSpeed({
  tool,
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" ? stagedInput.file ?? null : null
  );
  const [speed, setSpeed] = useState(1.25);
  const [reverse, setReverse] = useState(false);
  const [result, setResult] = useState<AudioTrimResult | null>(null);
  const previewUrl = useObjectUrl(result?.blob ?? null);
  const [busy, setBusy] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    const t = window.setTimeout(() => {
      setBusy(true);
      void transformAudioSpeedReverse(sourceFile, { speed, reverse })
        .then((res) => {
          if (active) {
            setResult(res);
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
  }, [notify, sourceFile, speed, reverse]);

  const loadFile = (f: File) => {
    setResult(null);
    setSourceFile(f);
    onRecordFile(f, tool.slug);
    notify(`Loaded ${f.name}`, "success");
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
            downloadBlob(result.blob, `${stem}-${speed}x.wav`);
            notify("Downloaded processed WAV", "success");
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
                Change audio speed (0.5×–2.0×) or reverse playback locally
              </p>
              <p className="mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
                Renders speed adjustments and reversed buffers in Web Audio and exports lossless 16-bit WAV.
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
              {result && (
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                    <p className="text-[var(--text-muted)]">New Duration</p>
                    <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                      {formatDuration(result.durationSeconds)} ({speed}×{reverse ? " · Reversed" : ""})
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                    <p className="text-[var(--text-muted)]">WAV Output</p>
                    <p className="mt-0.5 font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                      {formatBytes(result.blob.size)}
                    </p>
                  </div>
                </div>
              )}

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
            <div className="flex justify-between font-semibold">
              <span className="text-[var(--text-primary)]">Playback Speed</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {speed.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={speed}
              onChange={(e) => { setResult(null); setSpeed(Number(e.target.value)); }}
              className="w-full accent-[var(--accent)]"
            />
            <div className="grid grid-cols-4 gap-1 pt-1">
              {[0.75, 1, 1.25, 1.5].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => { if (sp !== speed) setResult(null); setSpeed(sp); }}
                  className={`rounded-lg border py-1 font-[family-name:var(--font-mono)] font-bold ${
                    speed === sp
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
            <span className="font-medium text-[var(--text-primary)]">Reverse Audio</span>
            <input
              type="checkbox"
              checked={reverse}
              onChange={(e) => { setResult(null); setReverse(e.target.checked); }}
              className="size-4 accent-[var(--accent)]"
            />
          </label>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
