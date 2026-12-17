"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Circle, Download, FileUp, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function CircleCrop({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [ringWidth, setRingWidth] = useState(6);
  const [ringColor, setRingColor] = useState("#0f766e");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const drawing = useMemo(() => ({ sourceFile, ringWidth, ringColor }), [sourceFile, ringWidth, ringColor]);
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
      const size = Math.min(bmp.width, bmp.height);
      const sx = Math.round((bmp.width - size) / 2);
      const sy = Math.round((bmp.height - size) / 2);
      const c = canvasRef.current;
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      if (!ctx) {
        bmp.close();
        return;
      }
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, Math.max(0, (size - ringWidth) / 2), 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(bmp, sx, sy, size, size, 0, 0, size, size);
      ctx.restore();

      if (ringWidth > 0) {
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = ringWidth;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, Math.max(0, (size - ringWidth) / 2), 0, Math.PI * 2);
        ctx.stroke();
      }
      bmp.close();
      c.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          notify("The browser could not encode this PNG.", "warn");
          return;
        }
        const name = sourceFile.name.replace(/\.[^.]+$/, "") + "-circle.png";
        setEncoded({ drawing, file: new File([blob], name, { type: "image/png" }) });
      }, "image/png");
    }).catch(() => {
      if (!cancelled) notify("Could not process this image.", "warn");
    });
    return () => {
      cancelled = true;
    };
  }, [sourceFile, ringWidth, ringColor, drawing, notify]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "circle-crop");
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
            onClick={async () => {
              const s = await generateSamplePhotoFile();
              handleLoad(s);
              notify("Loaded sample avatar image", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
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

      <WorkspaceSplit initial={260} className="gap-6 p-5 sm:p-6">
        <div>
          {!sourceFile ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Circle className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Crop any image into a transparent circular avatar with an optional ring border.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Circle crop preview"
              className="mx-auto max-h-[340px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Ring Width</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{ringWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              value={ringWidth}
              onChange={(e) => setRingWidth(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Ring Color</label>
            <input
              type="color"
              value={ringColor}
              onChange={(e) => setRingColor(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            />
          </div>
        </aside>
      </WorkspaceSplit>
      {output && (
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5">
          <ToolChainBar
            file={output}
            currentSlug="circle-crop"
          />
        </div>
      )}
    </div>
  );
}
