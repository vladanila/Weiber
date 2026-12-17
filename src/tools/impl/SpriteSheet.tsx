"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { Copy, Download, FileUp, LayoutGrid, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { copyToClipboard, downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function SpriteSheet({
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [cellSize, setCellSize] = useState(128);
  const [cols, setCols] = useState(4);
  const [cssCode, setCssCode] = useState("");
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
      const rows = Math.ceil(bmps.length / cols);
      c.width = cols * cellSize;
      c.height = rows * cellSize;
      const ctx = c.getContext("2d");
      if (!ctx) {
        bmps.forEach((b) => b.close());
        return;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      const cssLines: string[] = [];

      bmps.forEach((b, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = col * cellSize;
        const y = row * cellSize;
        ctx.drawImage(b, x, y, cellSize, cellSize);
        cssLines.push(
          `.sprite-${i + 1} { width: ${cellSize}px; height: ${cellSize}px; background-position: -${x}px -${y}px; }`
        );
        b.close();
      });
      setCssCode(cssLines.join("\n"));
    });
    return () => {
      cancelled = true;
    };
  }, [files, cellSize, cols]);

  const handleSamples = async () => {
    const a = await generateSamplePhotoFile();
    const b = await generateSamplePhotoFile();
    const c = await generateSamplePhotoFile();
    setFiles([a, b, c]);
    notify("Loaded 3 sample sprites", "info");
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
            onRecordFile(picked[0], "sprite-sheet");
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
            <span>Add Sprites ({files.length})</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSamples()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample (3)</span>
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setCssCode("");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!cssCode}
            onClick={async () => {
              const ok = await copyToClipboard(cssCode);
              notify(ok ? "Copied sprite CSS" : "Clipboard unavailable", ok ? "success" : "warn");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold disabled:opacity-45"
          >
            <Copy className="size-3.5" />
            <span>Copy CSS</span>
          </button>
          <button
            type="button"
            disabled={files.length === 0}
            onClick={() => {
              canvasRef.current?.toBlob((blob) => {
                if (!blob) return;
                downloadBlob(blob, "weiber-sprite-sheet.png");
                notify("Exported sprite sheet PNG", "success");
              }, "image/png");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
          >
            <Download className="size-3.5" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>

      <WorkspaceSplit initial={260} className="gap-6 p-5 sm:p-6">
        <div className="space-y-4">
          {files.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <LayoutGrid className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Pack multiple icons or frames into a uniform sprite sheet PNG + CSS coordinates.
              </p>
            </div>
          ) : (
            <>
              <canvas
                ref={canvasRef}
                aria-label="Sprite sheet preview"
                className="max-h-[320px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
              />
              {cssCode && (
                <pre className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-[11px]">
                  {cssCode}
                </pre>
              )}
            </>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Cell Size (px)</label>
            <input
              type="number"
              min={16}
              max={512}
              value={cellSize}
              onChange={(e) => setCellSize(Math.max(16, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--text-primary)]">Columns</label>
            <input
              type="number"
              min={1}
              max={12}
              value={cols}
              onChange={(e) => setCols(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
