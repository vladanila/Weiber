"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { zipSync } from "fflate";
import { Download, FileUp, Grid, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ImageSplitter({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file?.type.startsWith("image/")
      ? stagedInput.file
      : null
  );
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(3);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = (file: File | null) => {
    if (!file) return;
    setSourceFile(file);
    onRecordFile(file, "image-splitter");
  };

  const handleSample = async () => {
    const sample = await generateSamplePhotoFile();
    handleLoad(sample);
    notify("Loaded sample image", "info");
  };

  const handleExportZip = async () => {
    if (!sourceFile) return;
    setBusy(true);
    try {
      const bmp = await createImageBitmap(sourceFile);
      const tileW = Math.floor(bmp.width / cols);
      const tileH = Math.floor(bmp.height / rows);
      const zipEntries: Record<string, Uint8Array> = {};

      const canvas = document.createElement("canvas");
      canvas.width = tileW;
      canvas.height = tileH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.clearRect(0, 0, tileW, tileH);
          ctx.drawImage(bmp, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
          const blob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Tile encode failed"))), "image/png")
          );
          zipEntries[`tile-r${r + 1}-c${c + 1}.png`] = new Uint8Array(await blob.arrayBuffer());
        }
      }
      bmp.close();

      const zipped = zipSync(zipEntries);
      const zipBlob = new Blob([new Uint8Array(zipped)], { type: "application/zip" });
      downloadBlob(
        zipBlob,
        `${sourceFile.name.replace(/\.[^.]+$/, "")}-${cols}x${rows}-tiles.zip`
      );
      notify(`Exported ${cols * rows} PNG tiles as ZIP`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Split failed", "warn");
    } finally {
      setBusy(false);
    }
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
          disabled={!sourceFile || busy}
          onClick={() => void handleExportZip()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Download className="size-3.5" />
          <span>{busy ? "Slicing…" : `Download ZIP (${cols * rows})`}</span>
        </button>
      </div>

      <WorkspaceSplit initial={280} className="gap-6 p-5 sm:p-6">
        <div className="space-y-2">
          {sourceFile ? (
            <>
              <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
                {sourceFile.name} · {formatBytes(sourceFile.size)}
              </p>
              <BitmapPreviewCanvas source={sourceFile} label="Image grid preview" />
            </>
          ) : (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
              <Grid className="size-8 text-[var(--accent)]" />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Open an image to slice it into equal grid tiles and download all tiles as a ZIP.
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">Columns</label>
              <input
                type="number"
                min={1}
                max={10}
                value={cols}
                onChange={(e) => setCols(Math.min(10, Math.max(1, Number(e.target.value))))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-[var(--text-primary)]">Rows</label>
              <input
                type="number"
                min={1}
                max={10}
                value={rows}
                onChange={(e) => setRows(Math.min(10, Math.max(1, Number(e.target.value))))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "2×2", c: 2, r: 2 },
              { label: "3×3", c: 3, r: 3 },
              { label: "4×4", c: 4, r: 4 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setCols(preset.c);
                  setRows(preset.r);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
