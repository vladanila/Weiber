"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, Eraser, FileUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function RemoveSolidBg({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [tolerance, setTolerance] = useState(42);
  const [targetHex, setTargetHex] = useState("#ffffff");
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
      const tr = parseInt(targetHex.slice(1, 3), 16) || 255;
      const tg = parseInt(targetHex.slice(3, 5), 16) || 255;
      const tb = parseInt(targetHex.slice(5, 7), 16) || 255;
      const maxDist = tolerance * 1.8;

      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
        if (dist <= maxDist) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceFile, tolerance, targetHex]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "remove-solid-bg");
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
      downloadBlob(blob, `${sourceFile.name.replace(/\.[^.]+$/, "")}-cutout.png`);
      notify("Exported transparent PNG", "success");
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
            <span>{sourceFile ? "Replace Image" : "Open Image"}</span>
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
          <span>Download PNG</span>
        </button>
      </div>

      <WorkspaceSplit initial={280} className="gap-6 p-5 sm:p-6">
        <div>
          {!sourceFile ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Eraser className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Remove solid white or colored backgrounds cleanly with adjustable color tolerance.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Cutout preview"
              className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Background Color</label>
            <input
              type="color"
              value={targetHex}
              onChange={(e) => setTargetHex(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Tolerance</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{tolerance}</span>
            </div>
            <input
              type="range"
              min={5}
              max={150}
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
