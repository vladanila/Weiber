"use client";

import { useEffect, useRef } from "react";
import { decodeImageAsset } from "@/lib/imageTools";

interface BitmapPreviewCanvasProps {
  source: Blob | null;
  label: string;
  className?: string;
}

export function BitmapPreviewCanvas({
  source,
  label,
  className,
}: BitmapPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    let cancelled = false;

    void decodeImageAsset(source)
      .then((asset) => {
        if (cancelled) {
          asset.release();
          return;
        }
        const minPreviewEdge = 512;
        const maxDim = Math.max(1, asset.width, asset.height);
        const scale = maxDim < minPreviewEdge ? Math.ceil(minPreviewEdge / maxDim) : 1;
        const w = Math.max(1, Math.round(asset.width * scale));
        const h = Math.max(1, Math.round(asset.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, w, h);
          ctx.imageSmoothingEnabled = scale === 1;
          asset.draw(ctx, 0, 0, w, h);
        }
        asset.release();
      })
      .catch(() => {
        // Ignore unrenderable intermediate blobs
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={label}
      className={
        className ??
        "max-h-[300px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
      }
    />
  );
}
