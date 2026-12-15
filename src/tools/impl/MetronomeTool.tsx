"use client";

import { Play, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function MetronomeTool() {
  const [bpm, setBpm] = useState(110);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(0);
  const tapTimesRef = useRef<number[]>([]);

  useEffect(() => {
    if (!running) return;
    const ctx = new AudioContext();
    let count = 0;
    const tick = () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isAccent = count % 4 === 0;
      osc.frequency.value = isAccent ? 980 : 660;
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
      setBeat((count % 4) + 1);
      count++;
    };
    tick();
    const id = window.setInterval(tick, Math.round(60000 / bpm));
    return () => {
      window.clearInterval(id);
      void ctx.close();
    };
  }, [running, bpm]);

  const handleTap = () => {
    const now = performance.now();
    const taps = [...tapTimesRef.current.filter((t) => now - t < 2500), now];
    tapTimesRef.current = taps;
    if (taps.length >= 2) {
      const diffs = taps.slice(1).map((t, i) => t - taps[i]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      setBpm(Math.min(240, Math.max(30, Math.round(60000 / avg))));
    }
  };

  return (
    <div className="studio-card space-y-6 rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Volume2 className="size-6 text-[var(--accent)]" />
          <div>
            <p className="font-[family-name:var(--font-mono)] text-3xl font-bold text-[var(--text-primary)]">
              {bpm} BPM
            </p>
            <p className="text-xs text-[var(--text-muted)]">Web Audio precision click track</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTap}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Tap Tempo
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            {running ? <Square className="size-3.5" /> : <Play className="size-3.5" />}
            <span>{running ? "Stop" : "Start"}</span>
          </button>
        </div>
      </div>

      <input
        type="range"
        min={30}
        max={240}
        value={bpm}
        onChange={(e) => setBpm(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />

      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((b) => (
          <div
            key={b}
            className={`flex h-14 items-center justify-center rounded-2xl border font-[family-name:var(--font-mono)] text-sm font-bold transition ${
              running && beat === b
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)]"
            }`}
          >
            {b}
          </div>
        ))}
      </div>
    </div>
  );
}
