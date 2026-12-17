"use client";

import { useEffect, useRef } from "react";

interface AudioWaveformProps {
  blob: Blob | null;
  height?: number;
  onSeek?: (ratio: number) => void;
}

export function AudioWaveform({ blob, height = 56, onSeek }: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !blob) return;

    let cancelled = false;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const draw = async () => {
      try {
        const buffer = await blob.arrayBuffer();
        const audioCtx = new AudioContext();
        const decoded = await audioCtx.decodeAudioData(buffer).finally(() => audioCtx.close());
        if (cancelled) return;

        const data = decoded.getChannelData(0);
        const width = canvas.width;
        const h = canvas.height;
        const bars = Math.max(48, Math.floor(width / 5));
        const step = Math.max(1, Math.floor(data.length / bars));

        ctx.clearRect(0, 0, width, h);
        const accent =
          getComputedStyle(document.documentElement)
            .getPropertyValue("--accent")
            .trim() || "#6366f1";
        ctx.fillStyle = accent;

        const barW = Math.max(2, width / bars - 1.5);
        for (let i = 0; i < bars; i++) {
          let peak = 0;
          const start = i * step;
          for (let j = 0; j < step && start + j < data.length; j++) {
            const v = Math.abs(data[start + j]);
            if (v > peak) peak = v;
          }
          const barH = Math.max(3, peak * (h - 6));
          const x = i * (width / bars);
          const y = (h - barH) / 2;
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, 2);
          ctx.fill();
        }
      } catch {
        // Ignore decode errors for unsupported codecs
      }
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [blob]);

  if (!blob) return null;

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={height}
      aria-label="Audio waveform"
      onClick={(e) => {
        if (!onSeek) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        onSeek(ratio);
      }}
      className={`h-14 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] ${
        onSeek ? "cursor-pointer" : ""
      }`}
    />
  );
}
