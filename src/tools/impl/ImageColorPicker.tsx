"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import {
  Copy,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import { decodeImageAsset, generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

interface PickedColor {
  hex: string;
  rgb: string;
  hsl: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function rgbToHslString(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function extractPalette(canvas: HTMLCanvasElement, limit = 6): PickedColor[] {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = Math.max(4, Math.floor(data.length / (4 * 800)) * 4);
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

  for (let i = 0; i < data.length; i += step) {
    if (data[i + 3] < 128) continue;
    const rq = Math.round(data[i] / 32) * 32;
    const gq = Math.round(data[i + 1] / 32) * 32;
    const bq = Math.round(data[i + 2] / 32) * 32;
    const key = `${rq},${gq},${bq}`;
    const prev = buckets.get(key);
    if (prev) {
      prev.count++;
    } else {
      buckets.set(key, {
        r: Math.min(255, rq),
        g: Math.min(255, gq),
        b: Math.min(255, bq),
        count: 1,
      });
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((c) => ({
      hex: rgbToHex(c.r, c.g, c.b),
      rgb: `rgb(${c.r}, ${c.g}, ${c.b})`,
      hsl: rgbToHslString(c.r, c.g, c.b),
    }));
}

export default function ImageColorPicker({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [activeColor, setActiveColor] = useState<PickedColor | null>(null);
  const [palette, setPalette] = useState<PickedColor[]>([]);
  const [history, setHistory] = useState<PickedColor[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const paintFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        notify("Please select a raster image", "warn");
        return;
      }
      const asset = await decodeImageAsset(file);
      try {
        setSourceFile(file);
        onRecordFile(file, tool.slug);

        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = asset.width;
          canvas.height = asset.height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            asset.draw(ctx, 0, 0, canvas.width, canvas.height);
            const extracted = extractPalette(canvas, 6);
            setPalette(extracted);
            if (extracted[0]) setActiveColor(extracted[0]);
          }
        }
        notify(`Loaded ${file.name} for pixel inspection`, "success");
      } finally {
        asset.release();
      }
    },
    [notify, onRecordFile, tool.slug]
  );

  useEffect(() => {
    if (
      stagedInput?.mode !== "file" ||
      !stagedInput.file ||
      !stagedInput.mime.startsWith("image/")
    ) {
      return;
    }
    if (handoffRef.current === stagedInput.id) return;
    handoffRef.current = stagedInput.id;
    const f = stagedInput.file;
    const t = window.setTimeout(() => {
      onClearStagedInput();
      void paintFile(f);
    }, 20);
    return () => window.clearTimeout(t);
  }, [onClearStagedInput, paintFile, stagedInput]);

  const handleCanvasPick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(canvas.width - 1, Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width))
    );
    const y = Math.max(
      0,
      Math.min(canvas.height - 1, Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height))
    );
    const px = ctx.getImageData(x, y, 1, 1).data;
    const picked: PickedColor = {
      hex: rgbToHex(px[0], px[1], px[2]),
      rgb: `rgb(${px[0]}, ${px[1]}, ${px[2]})`,
      hsl: rgbToHslString(px[0], px[1], px[2]),
    };
    setActiveColor(picked);
    setHistory((prev) =>
      [picked, ...prev.filter((item) => item.hex !== picked.hex)].slice(0, 12)
    );
  };

  const copyColorValue = async (val: string) => {
    const ok = await copyToClipboard(val);
    notify(ok ? `Copied ${val}` : "Clipboard unavailable", ok ? "success" : "warn");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void paintFile(f);
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Select Image</span>
          </button>
          <button
            type="button"
            onClick={() => void generateSamplePhotoFile().then(paintFile)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Photo</span>
          </button>
          {sourceFile && (
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setActiveColor(null);
                setPalette([]);
                setHistory([]);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {palette.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const css = palette
                .map((c, idx) => `--palette-${idx + 1}: ${c.hex};`)
                .join("\n");
              void copyColorValue(css);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <Copy className="size-3.5" />
            <span>Copy CSS Palette</span>
          </button>
        )}
      </div>

      {/* Main Split */}
      <WorkspaceSplit initial={310}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void paintFile(f);
          }}
          className={`min-h-[380px] border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {!sourceFile && (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Drop any image to sample pixel colors &amp; extract its palette
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Click anywhere on the image canvas to copy exact HEX, RGB, or HSL codes, plus inspect automatic dominant color swatches.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
                >
                  <FileUp className="size-3.5" />
                  Select Image
                </button>
                <button
                  type="button"
                  onClick={() => void generateSamplePhotoFile().then(paintFile)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="size-3.5 text-[var(--amber)]" />
                  Try Sample Photo
                </button>
              </div>
            </div>
          )}
          <div className={sourceFile ? "space-y-3" : "hidden"}>
            <p className="text-center text-xs text-[var(--text-muted)]">
              Click anywhere on the canvas below to sample a pixel color.
            </p>
            <div className="flex justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasPick}
                className="h-auto max-h-[440px] w-auto max-w-full cursor-crosshair rounded-lg object-contain shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* Right Color Readout & Swatches */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          {activeColor ? (
            <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div
                className="h-14 w-full rounded-xl border border-[var(--border-subtle)]"
                style={{ backgroundColor: activeColor.hex }}
              />
              {(
                [
                  { label: "HEX", value: activeColor.hex },
                  { label: "RGB", value: activeColor.rgb },
                  { label: "HSL", value: activeColor.hsl },
                ] as const
              ).map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                    {row.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyColorValue(row.value)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    <span>{row.value}</span>
                    <Copy className="size-3 text-[var(--text-muted)]" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-[var(--text-muted)]">
              Load an image to inspect pixel colors and dominant tones.
            </div>
          )}

          {palette.length > 0 && (
            <div className="space-y-2">
              <p className="font-[family-name:var(--font-mono)] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Dominant Palette
              </p>
              <div className="grid grid-cols-3 gap-2">
                {palette.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      setActiveColor(c);
                      void copyColorValue(c.hex);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-left hover:border-[var(--accent)]"
                  >
                    <span
                      className="size-4 shrink-0 rounded-md border border-[var(--border-subtle)]"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="truncate font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[var(--text-primary)]">
                      {c.hex}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="space-y-2">
              <p className="font-[family-name:var(--font-mono)] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Sampled History
              </p>
              <div className="flex flex-wrap gap-1.5">
                {history.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.hex}
                    onClick={() => {
                      setActiveColor(c);
                      void copyColorValue(c.hex);
                    }}
                    className="size-7 rounded-lg border border-[var(--border-strong)] transition hover:scale-110"
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </aside>
      </WorkspaceSplit>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {sourceFile ? `Inspecting ${sourceFile.name}` : "Ready to sample pixels locally"}
        </span>
        <span className="text-[var(--text-muted)]">
          Canvas getImageData · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
