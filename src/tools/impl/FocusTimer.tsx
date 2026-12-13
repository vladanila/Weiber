"use client";

import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import type { ToolComponentProps } from "@/tools/types";

const POMODORO_PRESETS = [
  { label: "Focus (25m)", secs: 25 * 60 },
  { label: "Short Break (5m)", secs: 5 * 60 },
  { label: "Deep Work (50m)", secs: 50 * 60 },
] as const;

function playDoneChime() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Ignore autoplay restriction
  }
}

function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function FocusTimer({ notify }: ToolComponentProps) {
  const [mode, setMode] = useState<"timer" | "stopwatch">("timer");
  const [durationSecs, setDurationSecs] = useState(25 * 60);
  const [remainingSecs, setRemainingSecs] = useState(25 * 60);
  const [elapsedSecs, setElapsedSecs] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (mode === "timer") {
        setRemainingSecs((prev) => {
          if (prev <= 1) {
            setRunning(false);
            playDoneChime();
            notify("Focus timer complete!", "success");
            return 0;
          }
          return prev - 1;
        });
      } else {
        setElapsedSecs((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, notify]);

  const handleSelectPreset = (secs: number) => {
    setRunning(false);
    setMode("timer");
    setDurationSecs(secs);
    setRemainingSecs(secs);
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-xs">
          {(["timer", "stopwatch"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setRunning(false);
                setMode(m);
              }}
              className={`rounded-lg px-3.5 py-1.5 font-semibold capitalize transition ${
                mode === m
                  ? "bg-[var(--ink-pill-bg)] text-[var(--ink-pill-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {mode === "timer" && (
          <div className="flex flex-wrap gap-1.5">
            {POMODORO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleSelectPreset(p.secs)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  durationSecs === p.secs
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="my-10 text-center">
        <p className="font-[family-name:var(--font-mono)] text-6xl font-bold tracking-tight text-[var(--text-primary)] sm:text-7xl">
          {formatClock(mode === "timer" ? remainingSecs : elapsedSecs)}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            {running ? <Pause className="size-4" /> : <Play className="size-4" />}
            <span>{running ? "Pause" : "Start"}</span>
          </button>

          {mode === "stopwatch" && (
            <button
              type="button"
              disabled={!running}
              onClick={() => setLaps((prev) => [elapsedSecs, ...prev])}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-45"
            >
              <Flag className="size-4" />
              <span>Lap</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              if (mode === "timer") {
                setRemainingSecs(durationSecs);
              } else {
                setElapsedSecs(0);
                setLaps([]);
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)]"
          >
            <RotateCcw className="size-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {mode === "stopwatch" && laps.length > 0 && (
        <div className="mx-auto max-w-md space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
          {laps.map((lapSec, i) => (
            <div
              key={i}
              className="flex justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 font-[family-name:var(--font-mono)] text-xs"
            >
              <span className="text-[var(--text-muted)]">Lap {laps.length - i}</span>
              <span className="font-bold text-[var(--text-primary)]">
                {formatClock(lapSec)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
