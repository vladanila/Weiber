"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Download, FileUp, Sparkles, Wand2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

type EffectKind = "grayscale" | "sepia" | "invert" | "posterize" | "vignette" | "sketch";

export default function ImageEffects({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [effect, setEffect] = useState<EffectKind>("vignette");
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

      if (effect === "grayscale") {
        for (let i = 0; i < d.length; i += 4) {
          const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          d[i] = d[i + 1] = d[i + 2] = g;
        }
      } else if (effect === "sepia") {
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
          d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
          d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
        }
      } else if (effect === "invert") {
        for (let i = 0; i < d.length; i += 4) {
          d[i] = 255 - d[i];
          d[i + 1] = 255 - d[i + 1];
          d[i + 2] = 255 - d[i + 2];
        }
      } else if (effect === "posterize") {
        for (let i = 0; i < d.length; i += 4) {
          d[i] = Math.round(d[i] / 64) * 64;
          d[i + 1] = Math.round(d[i + 1] / 64) * 64;
          d[i + 2] = Math.round(d[i + 2] / 64) * 64;
        }
      } else if (effect === "sketch") {
        for (let i = 0; i < d.length; i += 4) {
          const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const v = g > 140 ? 245 : g > 90 ? 150 : 30;
          d[i] = d[i + 1] = d[i + 2] = v;
        }
      }
      ctx.putImageData(img, 0, 0);

      if (effect === "vignette") {
        const grad = ctx.createRadialGradient(
          c.width / 2,
          c.height / 2,
          c.width * 0.25,
          c.width / 2,
          c.height / 2,
          c.width * 0.75
        );
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(0,0,0,0.65)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sourceFile, effect]);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "image-effects");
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
      downloadBlob(blob, `${sourceFile.name.replace(/\.[^.]+$/, "")}-${effect}.png`);
      notify("Exported filtered PNG", "success");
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
              <Wand2 className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Apply creative pixel effects locally via Canvas 2D.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Effect preview"
              className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <p className="font-semibold text-[var(--text-primary)]">Preset Effect</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "vignette", label: "Vignette" },
                { id: "grayscale", label: "Grayscale" },
                { id: "sepia", label: "Sepia" },
                { id: "invert", label: "Invert" },
                { id: "posterize", label: "Posterize" },
                { id: "sketch", label: "Ink Sketch" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setEffect(item.id)}
                className={`rounded-xl border py-2 font-semibold ${
                  effect === item.id
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
