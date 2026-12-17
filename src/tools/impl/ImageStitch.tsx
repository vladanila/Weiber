"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Columns2, Download, FileUp, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ImageStitch({
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [direction, setDirection] = useState<"vertical" | "horizontal">("vertical");
  const [gap, setGap] = useState(12);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (files.length === 0 || !canvasRef.current) return;
    let cancelled = false;
    void Promise.all(files.map((f) => createImageBitmap(f))).then((bmps) => {
      if (cancelled || !canvasRef.current) {
        bmps.forEach((b) => b.close());
        return;
      }
      const c = canvasRef.current;
      if (direction === "vertical") {
        c.width = Math.max(...bmps.map((b) => b.width));
        c.height =
          bmps.reduce((sum, b) => sum + b.height, 0) + gap * Math.max(0, bmps.length - 1);
      } else {
        c.width =
          bmps.reduce((sum, b) => sum + b.width, 0) + gap * Math.max(0, bmps.length - 1);
        c.height = Math.max(...bmps.map((b) => b.height));
      }
      const ctx = c.getContext("2d");
      if (!ctx) {
        bmps.forEach((b) => b.close());
        return;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      let offset = 0;
      for (const b of bmps) {
        if (direction === "vertical") {
          ctx.drawImage(b, Math.round((c.width - b.width) / 2), offset);
          offset += b.height + gap;
        } else {
          ctx.drawImage(b, offset, Math.round((c.height - b.height) / 2));
          offset += b.width + gap;
        }
        b.close();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [files, direction, gap]);

  const handleSamples = async () => {
    const a = await generateSamplePhotoFile();
    const b = await generateSamplePhotoFile();
    setFiles([a, b]);
    notify("Loaded 2 sample images", "info");
  };

  const handleDownload = () => {
    if (!canvasRef.current || files.length === 0) return;
    canvasRef.current.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `weiber-stitched-${direction}.png`);
      notify("Exported stitched PNG", "success");
    }, "image/png");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          if (picked.length > 0) {
            setFiles((prev) => [...prev, ...picked]);
            onRecordFile(picked[0], "image-stitch");
          }
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Add Images ({files.length})</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSamples()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Pair</span>
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => setFiles([])}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={files.length === 0}
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>Download PNG</span>
        </button>
      </div>

      <WorkspaceSplit initial={280} className="gap-6 p-5 sm:p-6">
        <div>
          {files.length === 0 ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Columns2 className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Stitch multiple screenshots vertically or side-by-side into one PNG.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              aria-label="Stitched image preview"
              className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
            />
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <span className="font-semibold text-[var(--text-primary)]">Layout</span>
            <div className="grid grid-cols-2 gap-2">
              {(["vertical", "horizontal"] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirection(dir)}
                  className={`rounded-xl border py-2 font-semibold capitalize ${
                    direction === dir
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Gap</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--text-muted)]">{gap}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={64}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
