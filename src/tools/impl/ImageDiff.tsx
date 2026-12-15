"use client";

import { Diff, FileUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

export default function ImageDiff({
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [stats, setStats] = useState<{
    similarityPct: string;
    diffPixels: number;
    totalPixels: number;
  } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const refA = useRef<HTMLInputElement | null>(null);
  const refB = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!fileA || !fileB || !canvasRef.current) return;
    let cancelled = false;

    void (async () => {
      try {
        const [bmpA, bmpB] = await Promise.all([
          createImageBitmap(fileA),
          createImageBitmap(fileB),
        ]);
        if (cancelled) {
          bmpA.close();
          bmpB.close();
          return;
        }
        const w = Math.max(bmpA.width, bmpB.width);
        const h = Math.max(bmpA.height, bmpB.height);

        const cA = document.createElement("canvas");
        const cB = document.createElement("canvas");
        cA.width = cB.width = w;
        cA.height = cB.height = h;
        const ctxA = cA.getContext("2d");
        const ctxB = cB.getContext("2d");
        const outCanvas = canvasRef.current;
        const ctxOut = outCanvas?.getContext("2d");
        if (!ctxA || !ctxB || !ctxOut || !outCanvas) {
          bmpA.close();
          bmpB.close();
          return;
        }

        outCanvas.width = w;
        outCanvas.height = h;
        ctxA.drawImage(bmpA, 0, 0);
        ctxB.drawImage(bmpB, 0, 0);
        bmpA.close();
        bmpB.close();

        const dataA = ctxA.getImageData(0, 0, w, h).data;
        const dataB = ctxB.getImageData(0, 0, w, h).data;
        const outImg = ctxOut.createImageData(w, h);
        let diffPixels = 0;

        for (let i = 0; i < dataA.length; i += 4) {
          const delta =
            Math.abs(dataA[i] - dataB[i]) +
            Math.abs(dataA[i + 1] - dataB[i + 1]) +
            Math.abs(dataA[i + 2] - dataB[i + 2]) +
            Math.abs(dataA[i + 3] - dataB[i + 3]);
          if (delta > 24) {
            diffPixels++;
            outImg.data[i] = 244;
            outImg.data[i + 1] = 63;
            outImg.data[i + 2] = 94;
            outImg.data[i + 3] = 255;
          } else {
            outImg.data[i] = Math.round(dataA[i] * 0.35 + 160);
            outImg.data[i + 1] = Math.round(dataA[i + 1] * 0.35 + 160);
            outImg.data[i + 2] = Math.round(dataA[i + 2] * 0.35 + 160);
            outImg.data[i + 3] = 255;
          }
        }

        ctxOut.putImageData(outImg, 0, 0);
        const totalPixels = w * h;
        const similarityPct = (((totalPixels - diffPixels) / Math.max(1, totalPixels)) * 100).toFixed(2);
        setStats({ similarityPct, diffPixels, totalPixels });
      } catch {
        notify("Could not compare images", "warn");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fileA, fileB, notify]);

  const handleLoadSamples = async () => {
    const a = await generateSamplePhotoFile();
    const bmp = await createImageBitmap(a);
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.drawImage(bmp, 0, 0);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(Math.round(c.width * 0.35), Math.round(c.height * 0.35), 140, 90);
    }
    bmp.close();
    const bBlob = await new Promise<Blob>((resolve) =>
      c.toBlob((blob) => resolve(blob ?? a), "image/png")
    );
    const b = new File([bBlob], "sample-modified.png", { type: "image/png" });
    setFileA(a);
    setFileB(b);
    notify("Loaded sample A & modified B", "info");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={refA}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          if (f) {
            setFileA(f);
            onRecordFile(f, "image-diff");
          }
          e.target.value = "";
        }}
      />
      <input
        ref={refB}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          if (f) {
            setFileB(f);
            onRecordFile(f, "image-diff");
          }
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refA.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>{fileA ? `A: ${fileA.name}` : "Image A"}</span>
          </button>
          <button
            type="button"
            onClick={() => refB.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--sky)]" />
            <span>{fileB ? `B: ${fileB.name}` : "Image B"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLoadSamples()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Pair</span>
          </button>
        </div>

        {stats && (
          <span className="rounded-lg bg-[var(--accent-soft)] px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent)]">
            {stats.similarityPct}% match ({stats.diffPixels.toLocaleString()} px changed)
          </span>
        )}
      </div>

      <div className="p-5 sm:p-6">
        {!fileA || !fileB ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
            <Diff className="size-8 text-[var(--accent)]" />
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Select Image A and Image B (or load the sample pair) to highlight pixel differences locally.
            </p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            aria-label="Pixel diff output"
            className="max-h-[420px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
          />
        )}
      </div>
    </div>
  );
}
