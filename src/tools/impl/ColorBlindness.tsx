"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, Eye, FileUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

type VisionType = "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

const MATRICES: Record<VisionType, number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
};

export default function ColorBlindness({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [vision, setVision] = useState<VisionType>("deuteranopia");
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
      const m = MATRICES[vision];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        d[i] = Math.min(255, r * m[0] + g * m[1] + b * m[2]);
        d[i + 1] = Math.min(255, r * m[3] + g * m[4] + b * m[5]);
        d[i + 2] = Math.min(255, r * m[6] + g * m[7] + b * m[8]);
      }
      ctx.putImageData(img, 0, 0);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceFile, vision]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "color-blindness");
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
              notify("Loaded sample image", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!sourceFile}
          onClick={() => {
            canvasRef.current?.toBlob((blob) => {
              if (!blob) return;
              downloadBlob(blob, `weiber-${vision}.png`);
              notify(`Exported ${vision} simulation`, "success");
            }, "image/png");
          }}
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
              <Eye className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Simulate Protanopia, Deuteranopia, Tritanopia, and Achromatopsia on any UI screenshot or image.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Color blindness simulation"
              className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <p className="font-semibold text-[var(--text-primary)]">Vision Profile</p>
          {(["deuteranopia", "protanopia", "tritanopia", "achromatopsia"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVision(v)}
              className={`w-full rounded-xl border px-3 py-2 text-left font-semibold capitalize ${
                vision === v
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              {v}
            </button>
          ))}
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
