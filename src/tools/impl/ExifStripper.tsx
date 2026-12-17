"use client";

import { allocateArchiveNames, packFiles } from "@/lib/zipTools";
import {
  Archive,
  CheckCircle2,
  Download,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { downloadBlob } from "@/lib/browser";
import {
  IMAGE_FORMAT_OPTIONS,
  compressImageFile,
  generateSamplePhotoFile,
  type ImageOutputFormat,
} from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

interface StrippedPhotoItem {
  id: string;
  originalName: string;
  cleanName: string;
  origSize: number;
  cleanBlob: Blob;
  width: number;
  height: number;
}

function chooseTargetFormat(mime: string): { format: ImageOutputFormat; ext: string } {
  if (mime === "image/jpeg") return { format: "image/jpeg", ext: "jpg" };
  if (mime === "image/webp") return { format: "image/webp", ext: "webp" };
  return { format: "image/png", ext: "png" };
}

export default function ExifStripper({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [items, setItems] = useState<StrippedPhotoItem[]>([]);
  const [processing, setProcessing] = useState("");
  const busy = !!processing || !!stagedInput?.file;
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const scrubFiles = useCallback(async (list: File[]) => {
    const valid = list.filter((f) => f.type.startsWith("image/"));
    if (valid.length === 0) {
      notify("Select JPEG, PNG, or WebP photos", "warn");
      return;
    }
    setProcessing(valid[0].name);
    try {
      const cleaned: StrippedPhotoItem[] = [];
      for (let i = 0; i < valid.length; i++) {
        const f = valid[i];
        setProcessing(f.name);
        const { format, ext } = chooseTargetFormat(f.type);
        const res = await compressImageFile(f, {
          format,
          quality: 96,
          maxWidth: null,
        });
        const stem = f.name.replace(/\.[^.]+$/, "") || `photo-${i + 1}`;
        cleaned.push({
          id: `${Date.now()}-${i}-${f.name}`,
          originalName: f.name,
          cleanName: `${stem}-noexif.${IMAGE_FORMAT_OPTIONS.find((option) => option.mime === res.actualMime)?.ext ?? ext}`,
          origSize: f.size,
          cleanBlob: res.blob,
          width: res.width,
          height: res.height,
        });
      }
      setItems((prev) => {
        const names = allocateArchiveNames(cleaned.map((item) => item.cleanName), prev.map((item) => item.cleanName));
        return [...prev, ...cleaned.map((item, i) => ({ ...item, cleanName: names[i] }))];
      });
      onRecordFile(valid[0], tool.slug);
      notify(`Stripped EXIF/metadata from ${cleaned.length} photo(s)`, "success");
    } catch {
      notify("Could not process the photo. Try another image.", "warn");
    } finally {
      setProcessing("");
    }
  }, [notify, onRecordFile, tool.slug]);

  useEffect(() => {
    const file = stagedInput?.file;
    if (!file) return;
    const timer = window.setTimeout(() => {
      onClearStagedInput();
      void scrubFiles([file]);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [stagedInput, onClearStagedInput, scrubFiles]);

  const handleDownloadZip = async () => {
    if (items.length === 0) return;
    try {
      const archive = await packFiles(items.map((item) => ({ name: item.cleanName, blob: item.cleanBlob })));
      downloadBlob(archive.blob, "weiber-clean-photos.zip");
      notify(`Packed ${archive.count} files into ZIP`, "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create ZIP", "warn");
    }
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) void scrubFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Select Photos</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void generateSamplePhotoFile().then((f) => scrubFiles([f]))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Photo</span>
          </button>
          {items.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setItems([])}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
            >
              <Trash2 className="size-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={busy || items.length === 0}
          onClick={() => void handleDownloadZip()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Archive className="size-3.5" />
          <span>Download Clean ZIP ({items.length})</span>
        </button>
      </div>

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
          if (!busy) void scrubFiles(Array.from(e.dataTransfer.files));
        }}
        className={`min-h-[340px] p-5 sm:p-6 ${isDragging ? "bg-[var(--accent-soft)]" : ""}`}
      >
        {busy ? (
          <p role="status" className="break-all py-12 text-center text-sm text-[var(--text-secondary)]">
            Removing metadata from {processing || stagedInput?.name}…
          </p>
        ) : items.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 p-8 text-center">
            <p className="text-base font-bold text-[var(--text-primary)]">
              Drop photos to remove GPS coordinates, camera tags &amp; EXIF metadata
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
              Re-encodes raw pixel data locally at original resolution via Canvas so embedded EXIF, XMP, and location blocks are discarded cleanly.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
              >
                <FileUp className="size-3.5" />
                Select Photos
              </button>
              <button
                type="button"
                onClick={() => void generateSamplePhotoFile().then((f) => scrubFiles([f]))}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Sparkles className="size-3.5 text-[var(--amber)]" />
                Try Sample Photo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CheckCircle2 className="size-5 shrink-0 text-[var(--emerald)]" />
                  <div className="min-w-0">
                    <p className="truncate font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                      {item.cleanName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {item.width}×{item.height} px · EXIF/XMP/GPS removed · {formatBytes(item.origSize)} → {formatBytes(item.cleanBlob.size)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => downloadBlob(item.cleanBlob, item.cleanName)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Download className="size-3.5" />
                  Save Clean
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
