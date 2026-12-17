"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Activity, Download } from "lucide-react";
import { useRef, useState } from "react";
import { AudioWaveform } from "@/components/AudioWaveform";
import { encodePcmWavBlob } from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { ToolComponentProps } from "@/tools/types";

export default function FrequencySweep({ notify }: ToolComponentProps) {
  const [mode, setMode] = useState<"sweep" | "binaural">("sweep");
  const [startHz, setStartHz] = useState(120);
  const [endHz, setEndHz] = useState(1400);
  const [beatHz, setBeatHz] = useState(10);
  const [durationSec, setDurationSec] = useState(3);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrl = useObjectUrl(outputBlob);

  const handleGenerate = () => {
    const sr = 44100;
    const len = Math.max(1, Math.floor(sr * durationSec));
    const left = new Float32Array(len);
    const right = new Float32Array(len);

    if (mode === "sweep") {
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const freq = startHz + (endHz - startHz) * t;
        phase += (2 * Math.PI * freq) / sr;
        const sample = 0.35 * Math.sin(phase);
        left[i] = sample;
        right[i] = sample;
      }
    } else {
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        left[i] = 0.35 * Math.sin(2 * Math.PI * startHz * t);
        right[i] = 0.35 * Math.sin(2 * Math.PI * (startHz + beatHz) * t);
      }
    }

    const wav = encodePcmWavBlob([left, right], sr);
    setOutputBlob(wav);
    notify(
      mode === "sweep"
        ? `Generated ${startHz}→${endHz} Hz sweep`
        : `Generated ${startHz} Hz + ${beatHz} Hz binaural beat`,
      "success"
    );
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
          {(
            [
              { id: "sweep", label: "Frequency Sweep" },
              { id: "binaural", label: "Binaural Beats" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                mode === m.id ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Activity className="size-3.5 text-[var(--accent)]" />
            <span>Synthesize</span>
          </button>
          <button
            type="button"
            disabled={!outputBlob}
            onClick={() => {
              if (!outputBlob) return;
              downloadBlob(outputBlob, `weiber-${mode}.wav`);
              notify("Downloaded WAV", "success");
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
          {!previewUrl ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
              Click Synthesize to generate stereo test sweeps or binaural beats locally as PCM WAV.
            </div>
          ) : (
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

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">
              {mode === "sweep" ? "Start Freq (Hz)" : "Base Carrier (Hz)"}
            </label>
            <input
              type="number"
              min={20}
              max={8000}
              value={startHz}
              onChange={(e) => setStartHz(Math.max(20, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)]"
            />
          </div>

          {mode === "sweep" ? (
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">End Freq (Hz)</label>
              <input
                type="number"
                min={20}
                max={16000}
                value={endHz}
                onChange={(e) => setEndHz(Math.max(20, Number(e.target.value)))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)]"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">Beat Offset (Hz)</label>
              <input
                type="number"
                min={1}
                max={40}
                value={beatHz}
                onChange={(e) => setBeatHz(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Duration (sec)</label>
            <input
              type="number"
              min={1}
              max={15}
              value={durationSec}
              onChange={(e) => setDurationSec(Math.min(15, Math.max(1, Number(e.target.value))))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
