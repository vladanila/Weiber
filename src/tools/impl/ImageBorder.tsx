"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Sparkles, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ImageBorder({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [radius, setRadius] = useState(36);
  const [padding, setPadding] = useState(24);
  const [bgColor, setBgColor] = useState("#0f766e");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const drawing = useMemo(() => ({ sourceFile, radius, padding, bgColor }), [sourceFile, radius, padding, bgColor]);
  const [encoded, setEncoded] = useState<{ drawing: typeof drawing; file: File } | null>(null);
  const output = encoded?.drawing === drawing ? encoded.file : null;

  useEffect(() => {
    if (!sourceFile || !canvasRef.current) return;
    let cancelled = false;

    void createImageBitmap(sourceFile).then((bmp) => {
      if (cancelled || !canvasRef.current) {
        bmp.close();
        return;
      }
      const c = canvasRef.current;
      c.width = bmp.width + padding * 2;
      c.height = bmp.height + padding * 2;
      const ctx = c.getContext("2d");
      if (!ctx) {
        bmp.close();
        return;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      if (padding > 0) {
        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.roundRect(0, 0, c.width, c.height, radius + padding * 0.4);
        ctx.fill();
      }
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padding, padding, bmp.width, bmp.height, radius);
      ctx.clip();
      ctx.drawImage(bmp, padding, padding);
      ctx.restore();
      bmp.close();
      c.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          notify("The browser could not encode this PNG.", "warn");
          return;
        }
        const name = sourceFile.name.replace(/\.[^.]+$/, "") + "-rounded.png";
        setEncoded({ drawing, file: new File([blob], name, { type: "image/png" }) });
      }, "image/png");
    }).catch(() => {
      if (!cancelled) notify("Could not process this image.", "warn");
    });

    return () => {
      cancelled = true;
    };
  }, [sourceFile, radius, padding, bgColor, drawing, notify]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "image-border");
  };

  const handleSample = async () => {
    const sample = await generateSamplePhotoFile();
    handleLoad(sample);
    notify("Loaded sample image", "info");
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
            <span>Sample Image</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!output}
          onClick={() => output && downloadBlob(output, output.name)}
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
              <Square className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Round image corners and add a clean colored border or transparent PNG cutout.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Rounded image preview"
              className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Corner Radius</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{radius}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={160}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Border Padding</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{padding}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={96}
              value={padding}
              onChange={(e) => setPadding(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Frame Color</label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            />
          </div>
        </aside>
      </WorkspaceSplit>
      {output && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={output}
            currentSlug="image-border"
          />
        </div>
      )}
    </div>
  );
}
