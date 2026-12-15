"use client";

import { Activity, FileUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { decodeAudioBlob, generateSampleWavFile } from "@/lib/audioTools";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioSpectrogram({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file && stagedInput.mime.startsWith("audio/")
      ? stagedInput.file
      : null
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceFile || !canvasRef.current) return;
    let cancelled = false;

    void decodeAudioBlob(sourceFile)
      .then((decoded) => {
        if (cancelled || !canvasRef.current) return;
        const c = canvasRef.current;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        const data = decoded.getChannelData(0);
        const cols = 64;
        const rows = 24;
        const w = c.width;
        const h = c.height;
        const step = Math.max(1, Math.floor(data.length / cols));
        ctx.clearRect(0, 0, w, h);

        const cellW = w / cols;
        const cellH = h / rows;

        for (let col = 0; col < cols; col++) {
          const slice = data.slice(col * step, (col + 1) * step);
          for (let row = 0; row < rows; row++) {
            const bandStart = Math.floor((row / rows) * slice.length);
            const bandEnd = Math.max(bandStart + 1, Math.floor(((row + 1) / rows) * slice.length));
            let energy = 0;
            for (let k = bandStart; k < bandEnd; k++) {
              energy += Math.abs(slice[k]);
            }
            const avg = Math.min(1, (energy / (bandEnd - bandStart)) * 3.5);
            const hue = Math.round(210 - avg * 180);
            ctx.fillStyle = `hsla(${hue}, 85%, ${18 + avg * 48}%, 0.95)`;
            ctx.fillRect(col * cellW, h - (row + 1) * cellH, cellW - 1, cellH - 1);
          }
        }
      })
      .catch(() => {
        notify("Could not decode audio for spectrogram", "warn");
      });

    return () => {
      cancelled = true;
    };
  }, [sourceFile, notify]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "audio-spectrogram");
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex items-center gap-2">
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
              notify("Rendered spectrogram for sample WAV", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Audio</span>
          </button>
        </div>

        {sourceFile && (
          <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
            {sourceFile.name} · {formatBytes(sourceFile.size)}
          </span>
        )}
      </div>

      <div className="p-5 sm:p-6">
        {!sourceFile ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
            <Activity className="size-8 text-[var(--accent)]" />
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Open an audio clip to inspect time-frequency energy density locally.
            </p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            width={640}
            height={240}
            aria-label="Audio spectrogram canvas"
            className="h-60 w-full rounded-2xl border border-[var(--border-subtle)] bg-slate-950"
          />
        )}
      </div>
    </div>
  );
}
