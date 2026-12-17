"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { synthesizeToneOrNoiseWav } from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { ToolComponentProps } from "@/tools/types";

type SynthKind =
  | "sine"
  | "square"
  | "triangle"
  | "sawtooth"
  | "white-noise"
  | "pink-noise";

const KIND_OPTIONS: Array<{ id: SynthKind; label: string }> = [
  { id: "sine", label: "Sine Wave" },
  { id: "triangle", label: "Triangle" },
  { id: "square", label: "Square" },
  { id: "sawtooth", label: "Sawtooth" },
  { id: "white-noise", label: "White Noise" },
  { id: "pink-noise", label: "Pink Noise" },
];

export default function ToneGenerator({ notify }: ToolComponentProps) {
  const [kind, setKind] = useState<SynthKind>("sine");
  const [frequencyHz, setFrequencyHz] = useState(440);
  const [durationSec, setDurationSec] = useState(3);
  const [volumePct, setVolumePct] = useState(50);
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const previewUrl = useObjectUrl(wavBlob);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = synthesizeToneOrNoiseWav({
        kind,
        frequencyHz,
        durationSec,
        volume: volumePct / 100,
      });
      setWavBlob(next);
    }, 20);
    return () => window.clearTimeout(t);
  }, [kind, frequencyHz, durationSec, volumePct]);

  const isNoise = kind === "white-noise" || kind === "pink-noise";

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Volume2 className="size-4 text-[var(--accent)]" />
          <span>
            {isNoise
              ? `${kind === "white-noise" ? "White" : "Pink"} Noise`
              : `${frequencyHz} Hz ${kind}`}
          </span>
        </div>

        <button
          type="button"
          disabled={!wavBlob}
          onClick={() => {
            if (!wavBlob) return;
            const name = isNoise ? `${kind}.wav` : `tone-${frequencyHz}hz-${kind}.wav`;
            downloadBlob(wavBlob, name);
            notify(`Exported ${name}`, "success");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Download className="size-3.5" />
          <span>Download WAV</span>
        </button>
      </div>

      <WorkspaceSplit initial={310}>
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] p-6 lg:border-b-0 lg:border-r">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Waveform / Noise Signal
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {KIND_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKind(opt.id)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    kind === opt.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {previewUrl && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
              <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                Synthesized Audio Preview ({wavBlob ? formatBytes(wavBlob.size) : "—"})
              </p>
              <audio controls src={previewUrl} className="w-full" />
            </div>
          )}
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          {!isNoise && (
            <div className="space-y-2">
              <div className="flex justify-between font-semibold">
                <span className="text-[var(--text-primary)]">Frequency</span>
                <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                  {frequencyHz} Hz
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={2000}
                step={2}
                value={frequencyHz}
                onChange={(e) => setFrequencyHz(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
              <div className="grid grid-cols-4 gap-1">
                {[220, 432, 440, 1000].map((hz) => (
                  <button
                    key={hz}
                    type="button"
                    onClick={() => setFrequencyHz(hz)}
                    className={`rounded-lg border py-1 font-[family-name:var(--font-mono)] text-[11px] font-bold ${
                      frequencyHz === hz
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {hz}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex justify-between font-semibold">
              <span className="text-[var(--text-primary)]">Duration</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {durationSec}s
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={15}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between font-semibold">
              <span className="text-[var(--text-primary)]">Volume</span>
              <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--accent)]">
                {volumePct}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={volumePct}
              onChange={(e) => setVolumePct(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
