"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, PenTool, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function SignatureExtractor({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [threshold, setThreshold] = useState(165);
  const [inkColor, setInkColor] = useState("#0b0d12");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceFile || !canvasRef.current) return;
    let cancelled = false;
    void createImageBitmap(sourceFile).then((bmp) => {
      if (cancelled || !canvasRef.current) {
        bmp.close();
        return;
      }
      const c = canvasRef.current;
      c.width = bmp.width;
      c.height = bmp.height;
      const ctx = c.getContext("2d");
      if (!ctx) {
        bmp.close();
        return;
      }
      ctx.drawImage(bmp, 0, 0);
      bmp.close();

      const img = ctx.getImageData(0, 0, c.width, c.height);
      const d = img.data;
      const rInk = parseInt(inkColor.slice(1, 3), 16) || 11;
      const gInk = parseInt(inkColor.slice(3, 5), 16) || 13;
      const bInk = parseInt(inkColor.slice(5, 7), 16) || 18;

      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum >= threshold) {
          d[i + 3] = 0;
        } else {
          const alpha = Math.min(255, Math.round(((threshold - lum) / Math.max(1, threshold)) * 255 * 1.4));
          d[i] = rInk;
          d[i + 1] = gInk;
          d[i + 2] = bInk;
          d[i + 3] = alpha;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceFile, threshold, inkColor]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "signature-extractor");
  };

  const handleSample = async () => {
    const sample = await generateSamplePhotoFile();
    handleLoad(sample);
    notify("Loaded sample image", "info");
  };

  const handleDownload = () => {
    if (!canvasRef.current || !sourceFile) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `${sourceFile.name.replace(/\.[^.]+$/, "")}-signature.png`);
      notify("Exported transparent signature PNG", "success");
    }, "image/png");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          handleLoad(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{sourceFile ? "Replace Image" : "Open Signature Photo"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!sourceFile}
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Download Transparent PNG</span>
        </button>
      </div>

      <WorkspaceSplit initial={280} className="gap-6 p-5 sm:p-6">
        <div>
          {!sourceFile ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <PenTool className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Lift handwritten ink signatures off paper into crisp transparent PNGs.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Extracted signature preview"
              className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Paper Threshold</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{threshold}</span>
            </div>
            <input
              type="range"
              min={60}
              max={240}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Ink Color</label>
            <input
              type="color"
              value={inkColor}
              onChange={(e) => setInkColor(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
