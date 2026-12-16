"use client";

import { Copy, FileUp, Palette, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

function extractPaletteFromBitmap(bmp: ImageBitmap, count = 8): string[] {
  const canvas = document.createElement("canvas");
  const w = 64;
  const h = 64;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(bmp, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const buckets = new Map<string, number>();

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = Math.round(data[i] / 24) * 24;
    const g = Math.round(data[i + 1] / 24) * 24;
    const b = Math.round(data[i + 2] / 24) * 24;
    const hex =
      "#" +
      [Math.min(255, r), Math.min(255, g), Math.min(255, b)]
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("");
    buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
  }

  return Array.from(buckets.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([hex]) => hex);
}

export default function PaletteExtractor({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [colors, setColors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const processFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      try {
        const bmp = await createImageBitmap(file);
        const extracted = extractPaletteFromBitmap(bmp, 8);
        bmp.close();
        setColors(extracted);
        onRecordFile(file, "palette-extractor");
      } catch {
        notify("Could not decode image for palette extraction", "warn");
      }
    },
    [notify, onRecordFile]
  );

  useEffect(() => {
    if (
      stagedInput?.mode !== "file" ||
      !stagedInput.file ||
      !stagedInput.file.type.startsWith("image/")
    ) {
      return;
    }
    if (handoffRef.current === stagedInput.id) return;
    const timer = window.setTimeout(() => {
      handoffRef.current = stagedInput.id;
      void processFile(stagedInput.file ?? null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [processFile, stagedInput]);

  const handleSample = async () => {
    const sample = await generateSamplePhotoFile();
    await processFile(sample);
    notify("Extracted palette from sample image", "info");
  };

  const handleCopyCss = async () => {
    const css = colors.map((c, idx) => `--color-${idx + 1}: ${c};`).join("\n");
    const ok = await copyToClipboard(css);
    notify(ok ? "Copied CSS variables" : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void processFile(e.target.files?.[0] ?? null);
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
            <span>Open Image</span>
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
          disabled={colors.length === 0}
          onClick={() => void handleCopyCss()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy CSS Vars</span>
        </button>
      </div>

      <div className="p-5 sm:p-6">
        {colors.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
            <Palette className="size-8 text-[var(--accent)]" />
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Drop or select an image to extract its top 8 dominant colors locally.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-4">
            {colors.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(hex);
                  notify(ok ? `Copied ${hex}` : "Clipboard unavailable", ok ? "success" : "warn");
                }}
                className="group overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition hover:border-[var(--accent)]"
              >
                <div className="h-20 w-full" style={{ backgroundColor: hex }} />
                <div className="flex items-center justify-between px-3 py-2 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                  <span>{hex}</span>
                  <Copy className="size-3 text-[var(--text-muted)] group-hover:text-[var(--accent)]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
