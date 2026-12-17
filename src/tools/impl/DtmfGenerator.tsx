"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, Phone, Play } from "lucide-react";
import { useState } from "react";
import { encodePcmWavBlob } from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

const DTMF_MAP: Record<string, [number, number]> = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477], A: [697, 1633],
  "4": [770, 1209], "5": [770, 1336], "6": [770, 1477], B: [770, 1633],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477], C: [852, 1633],
  "*": [941, 1209], "0": [941, 1336], "#": [941, 1477], D: [941, 1633],
};

function playKeyTone(key: string) {
  const pair = DTMF_MAP[key];
  if (!pair) return;
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0.2;
  gain.connect(ctx.destination);
  for (const freq of pair) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  }
  window.setTimeout(() => void ctx.close(), 220);
}

export default function DtmfGenerator({ notify }: ToolComponentProps) {
  const [sequence, setSequence] = useState("5550199");

  const handleExport = () => {
    const keys = sequence.toUpperCase().split("").filter((k) => k in DTMF_MAP);
    if (keys.length === 0) {
      notify("Enter valid DTMF digits (0-9, *, #, A-D)", "warn");
      return;
    }
    const sr = 22050;
    const toneSamples = Math.floor(0.18 * sr);
    const gapSamples = Math.floor(0.06 * sr);
    const total = keys.length * (toneSamples + gapSamples);
    const pcm = new Float32Array(total);

    keys.forEach((k, idx) => {
      const [f1, f2] = DTMF_MAP[k];
      const offset = idx * (toneSamples + gapSamples);
      for (let i = 0; i < toneSamples; i++) {
        const t = i / sr;
        pcm[offset + i] =
          0.25 * (Math.sin(2 * Math.PI * f1 * t) + Math.sin(2 * Math.PI * f2 * t));
      }
    });

    const wav = encodePcmWavBlob([pcm], sr);
    downloadBlob(wav, "weiber-dtmf-tones.wav");
    notify(`Exported ${keys.length} DTMF tones as WAV`, "success");
  };

  const keys = Object.keys(DTMF_MAP);

  return (
    <WorkspaceSplit initial={280} className="studio-card gap-6 rounded-3xl p-5 sm:p-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={sequence}
            onChange={(e) => setSequence(e.target.value)}
            placeholder="Dial digits (0-9, *, #, A-D)"
            className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 font-[family-name:var(--font-mono)] text-sm font-bold"
          />
          <button
            type="button"
            onClick={() => {
              const valid = sequence.toUpperCase().split("").filter((k) => k in DTMF_MAP);
              valid.forEach((k, idx) => window.setTimeout(() => playKeyTone(k), idx * 220));
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold"
          >
            <Play className="size-3.5 text-[var(--accent)]" />
            <span>Play</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <Download className="size-3.5" />
            <span>Download WAV</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                playKeyTone(k);
                setSequence((s) => s + k);
              }}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 font-[family-name:var(--font-mono)] text-base font-bold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <aside className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
        <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <Phone className="size-3.5 text-[var(--accent)]" />
          Dual-Tone Matrix
        </p>
        <p className="text-[var(--text-muted)]">
          Tap any key to hear standard ITU-T Q.23 dual-frequency tones live via Web Audio and append to the dial export sequence.
        </p>
      </aside>
    </WorkspaceSplit>
  );
}
