"use client";

import { FileUp, Info, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ToolChainBar } from "@/components/ToolChainBar";
import { formatBytes } from "@/data/catalog";
import { generateSamplePhotoFile } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

interface ImageMetaReport {
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  aspectRatio: string;
  markers: string[];
}

async function inspectImageMarkers(file: File): Promise<ImageMetaReport> {
  const bmp = await createImageBitmap(file);
  const width = bmp.width;
  const height = bmp.height;
  bmp.close();

  const buf = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  const markers: string[] = [];

  if (buf[0] === 0xff && buf[1] === 0xd8) {
    markers.push("JPEG SOI");
    for (let i = 2; i < buf.length - 1; i++) {
      if (buf[i] === 0xff && buf[i + 1] === 0xe1) markers.push("APP1 (EXIF / XMP)");
      if (buf[i] === 0xff && buf[i + 1] === 0xed) markers.push("APP13 (IPTC)");
    }
  } else if (buf[0] === 0x89 && buf[1] === 0x50) {
    markers.push("PNG Header");
  } else if (buf[0] === 0x52 && buf[1] === 0x49) {
    markers.push("RIFF / WebP Container");
  }

  return {
    name: file.name,
    size: file.size,
    type: file.type || "unknown",
    width,
    height,
    aspectRatio: (width / Math.max(1, height)).toFixed(2),
    markers: Array.from(new Set(markers)),
  };
}

export default function ExifViewer({
  stagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [report, setReport] = useState<ImageMetaReport | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const handoffRef = useRef<string | null>(null);

  const loadId = useRef(0);
  const handleLoad = useCallback(
    async (file: File | null) => {
      if (!file) return;
      const id = ++loadId.current;
      setReport(null);
      setSourceFile(null);
      try {
        const info = await inspectImageMarkers(file);
        if (id !== loadId.current) return;
        setSourceFile(file);
        setReport(info);
        onRecordFile(file, "exif-viewer");
      } catch {
        notify("Could not inspect image metadata", "warn");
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
      void handleLoad(stagedInput.file ?? null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [handleLoad, stagedInput]);

  const handleSample = async () => {
    const sample = await generateSamplePhotoFile();
    await handleLoad(sample);
    notify("Inspected sample image metadata", "info");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void handleLoad(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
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

      <div className="p-5 sm:p-6">
        {!report ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
            <Info className="size-8 text-[var(--accent)]" />
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Inspect image dimensions, MIME type, and embedded EXIF/XMP/IPTC markers locally.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: "Dimensions", value: `${report.width} × ${report.height} px` },
                { label: "File Size", value: formatBytes(report.size) },
                { label: "MIME / Ratio", value: `${report.type} (${report.aspectRatio}:1)` },
              ].map((row) => (
                <div
                  key={row.label}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {row.label}
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                    {row.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs">
              <p className="font-semibold text-[var(--text-primary)]">Detected Segments</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {report.markers.length > 0 ? (
                  report.markers.map((m) => (
                    <span
                      key={m}
                      className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--accent)]"
                    >
                      {m}
                    </span>
                  ))
                ) : (
                  <span className="text-[var(--text-muted)]">No EXIF/XMP segments detected.</span>
                )}
              </div>
            </div>

            <ToolChainBar
              file={sourceFile}
              currentSlug="exif-viewer"
              label="Clean or process with"
            />
          </div>
        )}
      </div>
    </div>
  );
}
